-- WSM Pro Stages 3-5: currencies and regions, clean phone numbers, duplicates, notes, paging, search, totals, preferences.
begin;
-- Work done directly by the database owner (for example in the Supabase dashboard) carries no user. It must not be blocked by record keeping.
create or replace function public.set_workspace_id_from_membership() returns trigger language plpgsql security definer set search_path=public,auth as $$
begin
 if auth.uid() is null and coalesce(auth.role(),'') in ('','service_role') then
  if new.workspace_id is null and tg_table_name<>'audit_events' then raise exception 'Please select a workspace before creating this record.'; end if; return new; end if;
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 if new.workspace_id is null then raise exception 'Please select a workspace before creating this record.'; end if;
 if not exists(select 1 from public.workspace_members wm where wm.workspace_id=new.workspace_id and wm.user_id=auth.uid()) then raise exception 'You do not have access to the selected workspace.'; end if;
 return new; end $$;
-- One list of usable currencies. Metals, bond units and test codes are left out because nobody can be paid in them.
create table public.wsm_currencies(code text primary key check(code ~ '^[A-Z]{3}$'));
insert into public.wsm_currencies select unnest(string_to_array('AED,AFN,ALL,AMD,ANG,AOA,ARS,AUD,AWG,AZN,BAM,BBD,BDT,BGN,BHD,BIF,BMD,BND,BOB,BRL,BSD,BTN,BWP,BYN,BZD,CAD,CDF,CHF,CLP,CNY,COP,CRC,CUP,CVE,CZK,DJF,DKK,DOP,DZD,EGP,ERN,ETB,EUR,FJD,FKP,GBP,GEL,GHS,GIP,GMD,GNF,GTQ,GYD,HKD,HNL,HTG,HUF,IDR,ILS,INR,IQD,IRR,ISK,JMD,JOD,JPY,KES,KGS,KHR,KMF,KPW,KRW,KWD,KYD,KZT,LAK,LBP,LKR,LRD,LSL,LYD,MAD,MDL,MGA,MKD,MMK,MNT,MOP,MRU,MUR,MVR,MWK,MXN,MYR,MZN,NAD,NGN,NIO,NOK,NPR,NZD,OMR,PAB,PEN,PGK,PHP,PKR,PLN,PYG,QAR,RON,RSD,RUB,RWF,SAR,SBD,SCR,SDG,SEK,SGD,SHP,SLE,SOS,SRD,SSP,STN,SVC,SYP,SZL,THB,TJS,TMT,TND,TOP,TRY,TTD,TWD,TZS,UAH,UGX,USD,UYU,UZS,VED,VES,VND,VUV,WST,XAF,XCD,XOF,XPF,YER,ZAR,ZMW',','));

alter table public.workspaces add column country text not null default 'NG' check(country ~ '^[A-Z]{2}$'), add column timezone text not null default 'Africa/Lagos' check(length(timezone) between 2 and 60),
 add column phone text check(length(phone)<=30), add column address text check(length(address)<=500), add column store_slug text unique check(store_slug ~ '^[a-z0-9](?:[a-z0-9-]{1,38})[a-z0-9]$'), add column store_enabled boolean not null default false, add column store_intro text check(length(store_intro)<=500);

create table public.user_preferences(user_id uuid primary key references auth.users(id) on delete cascade, language text not null default 'en' check(language in ('en','fr','es','de','pt','ar')), locale text check(length(locale)<=20),
 timezone text check(length(timezone)<=60), currency text references public.wsm_currencies(code), notify_assigned boolean not null default true, notify_due boolean not null default true, updated_at timestamptz not null default now());

-- Numbers are compared in one international form, so 0803 123 4567 and +234 803 123 4567 are the same person.
create function public.wsm_dial_code(p_country text) returns text language sql immutable set search_path=pg_catalog as $$ select ('{"NG":"234","GH":"233","KE":"254","UG":"256","TZ":"255","RW":"250","ZA":"27","ZM":"260","ZW":"263","EG":"20","MA":"212","DZ":"213","TN":"216","SN":"221","CI":"225","CM":"237","ET":"251","BJ":"229","TG":"228","GB":"44","IE":"353","FR":"33","DE":"49","ES":"34","PT":"351","IT":"39","NL":"31","BE":"32","CH":"41","AT":"43","SE":"46","NO":"47","DK":"45","FI":"358","PL":"48","CZ":"420","HU":"36","RO":"40","GR":"30","TR":"90","US":"1","CA":"1","BR":"55","MX":"52","AR":"54","CL":"56","CO":"57","PE":"51","AU":"61","NZ":"64","IN":"91","PK":"92","BD":"880","LK":"94","NP":"977","CN":"86","JP":"81","KR":"82","SG":"65","MY":"60","ID":"62","PH":"63","TH":"66","VN":"84","AE":"971","SA":"966","QA":"974","KW":"965","BH":"973","OM":"968","JO":"962","LB":"961","IL":"972"}'::jsonb)->>p_country $$;
create function public.wsm_phone_key(p_phone text,p_country text) returns text language plpgsql immutable set search_path=pg_catalog,public as $$
declare d text:=regexp_replace(coalesce(p_phone,''),'[^0-9+]','','g'); cc text:=public.wsm_dial_code(p_country); begin
 if d like '+%' then d:=regexp_replace(d,'\D','','g');
 elsif d like '00%' then d:=substr(d,3);
 -- Italy keeps its leading zero, and North American numbers have none.
 elsif cc is not null and cc<>'39' and d like '0%' then d:=cc||ltrim(d,'0');
 elsif cc='1' and length(d)=10 then d:='1'||d;
 elsif cc is not null and length(d)<=10 and d not like cc||'%' then d:=cc||d; end if;
 return case when length(d) between 8 and 15 then d end; end $$;
alter table public.contacts add column phone_key text;
update public.contacts c set phone_key=public.wsm_phone_key(c.phone_e164,w.country) from public.workspaces w where w.id=c.workspace_id and c.phone_e164 is not null;
create index contacts_ws_phone_key_idx on public.contacts(workspace_id,phone_key) where phone_key is not null;
create index contacts_ws_email_idx on public.contacts(workspace_id,lower(email)) where email<>'';
create index contacts_ws_stage_idx on public.contacts(workspace_id,stage);
create function public.wsm_contact_defaults() returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$ begin
 if tg_op='INSERT' or new.phone_e164 is distinct from old.phone_e164 then
  new.phone_key:=public.wsm_phone_key(new.phone_e164,(select country from public.workspaces where id=new.workspace_id));
  if new.phone_key is not null then new.phone_e164:='+'||new.phone_key; end if; end if;
 if new.consent_status='opted_in' and (tg_op='INSERT' or old.consent_status is distinct from 'opted_in') and new.consent_at is null then new.consent_at:=now(); end if;
 if tg_op='UPDATE' then new.updated_at:=now(); end if; return new; end $$;
create trigger wsm_contact_defaults before insert or update on public.contacts for each row execute function public.wsm_contact_defaults();

-- WSM-014: every opportunity states its own currency.
alter table public.opportunities add column currency text, add column closed_at timestamptz, add column lost_reason text check(length(lost_reason)<=300);
alter table public.opportunities disable trigger user;
update public.opportunities o set currency=coalesce((select currency from public.products p where p.id=o.product_id),(select currency from public.contacts c where c.id=o.contact_id),(select currency from public.workspaces w where w.id=o.workspace_id));
alter table public.opportunities enable trigger user;
alter table public.opportunities alter column currency set not null;
create function public.wsm_opportunity_defaults() returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$ begin
 if new.currency is null then new.currency:=coalesce((select currency from public.products where id=new.product_id),(select currency from public.contacts where id=new.contact_id),(select currency from public.workspaces where id=new.workspace_id),'NGN'); end if;
 if new.stage in ('won','lost') then if tg_op='INSERT' or old.stage not in ('won','lost') then new.closed_at:=now(); end if; else new.closed_at:=null; new.lost_reason:=null; end if;
 if tg_op='UPDATE' then new.updated_at:=now(); end if; return new; end $$;
create trigger wsm_opportunity_defaults before insert or update on public.opportunities for each row execute function public.wsm_opportunity_defaults();
alter table public.tasks add column remind_at timestamptz;
create function public.wsm_task_defaults() returns trigger language plpgsql set search_path=pg_catalog,public as $$ begin
 if new.status='done' then if tg_op='INSERT' or old.status<>'done' then new.completed_at:=now(); end if; else new.completed_at:=null; end if;
 if tg_op='INSERT' and new.created_by is null then new.created_by:=auth.uid(); end if; if tg_op='UPDATE' then new.updated_at:=now(); end if; return new; end $$;
create trigger wsm_task_defaults before insert or update on public.tasks for each row execute function public.wsm_task_defaults();
-- An unknown currency is refused wherever money is stored.
create function public.wsm_check_currency() returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$ begin
 if not exists(select 1 from public.wsm_currencies where code=new.currency) and (tg_op='INSERT' or new.currency is distinct from old.currency) then raise exception 'That currency is not supported.' using errcode='23514'; end if; return new; end $$;
do $$ declare t text; begin foreach t in array array['workspaces','contacts','products','opportunities','orders'] loop execute format('create trigger zz_wsm_currency before insert or update on public.%I for each row execute function public.wsm_check_currency()',t); end loop; end $$;

drop function public.create_workspace_for_current_user(text,text,text);
create function public.create_workspace_for_current_user(workspace_name text,workspace_business_type text default 'general',workspace_currency text default 'NGN',workspace_country text default 'NG',workspace_timezone text default 'Africa/Lagos') returns uuid language plpgsql security definer set search_path=pg_catalog,public as $$
declare who uuid:=auth.uid(); id_new uuid; n text:=btrim(workspace_name); begin
 if who is null then raise exception 'Authentication required'; end if;
 perform pg_advisory_xact_lock(hashtextextended(who::text,0));
 if n is null or char_length(n) not between 2 and 100 then raise exception 'Workspace name must be between 2 and 100 characters'; end if;
 if workspace_business_type is null or workspace_business_type not in ('general','retail','services','education','freelance') then raise exception 'Unsupported business type'; end if;
 if not exists(select 1 from public.wsm_currencies where code=upper(btrim(workspace_currency))) then raise exception 'Unsupported currency'; end if;
 if not exists(select 1 from pg_timezone_names where name=workspace_timezone) then raise exception 'Unsupported time zone'; end if;
 if (select count(*) from public.workspace_members where user_id=who and role='owner')>=2 and not exists(select 1 from public.workspace_entitlements where user_id=who and status='active' and (expires_at is null or expires_at>now())) then raise exception 'FREE_WORKSPACE_LIMIT: Your two free workspaces have been used. Upgrade to create additional workspaces.'; end if;
 insert into public.workspaces(name,business_type,currency,country,timezone) values(n,workspace_business_type,upper(btrim(workspace_currency)),upper(workspace_country),workspace_timezone) returning id into id_new;
 insert into public.workspace_members(workspace_id,user_id,role) values(id_new,who,'owner'); return id_new; end $$;
revoke all on function public.create_workspace_for_current_user(text,text,text,text,text) from public,anon; grant execute on function public.create_workspace_for_current_user(text,text,text,text,text) to authenticated,service_role;

create function public.wsm_update_workspace(p_workspace uuid,p_actor uuid,p jsonb) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare w public.workspaces; begin
 if not exists(select 1 from public.workspace_members where workspace_id=p_workspace and user_id=p_actor and role in ('owner','admin')) then return jsonb_build_object('ok',false,'code','TEAM_ADMIN_REQUIRED'); end if;
 if p?'timezone' and not exists(select 1 from pg_timezone_names where name=p->>'timezone') then return jsonb_build_object('ok',false,'code','INVALID_TIMEZONE'); end if;
 if p?'currency' and not exists(select 1 from public.wsm_currencies where code=p->>'currency') then return jsonb_build_object('ok',false,'code','INVALID_CURRENCY'); end if;
 if p?'store_slug' and exists(select 1 from public.workspaces where store_slug=p->>'store_slug' and id<>p_workspace) then return jsonb_build_object('ok',false,'code','STORE_ADDRESS_TAKEN'); end if;
 update public.workspaces set name=coalesce(p->>'name',name),business_type=coalesce(p->>'business_type',business_type),currency=coalesce(p->>'currency',currency),country=coalesce(p->>'country',country),timezone=coalesce(p->>'timezone',timezone),
  phone=case when p?'phone' then nullif(p->>'phone','') else phone end,address=case when p?'address' then nullif(p->>'address','') else address end,store_slug=case when p?'store_slug' then nullif(p->>'store_slug','') else store_slug end,
  store_enabled=coalesce((p->>'store_enabled')::boolean,store_enabled),store_intro=case when p?'store_intro' then nullif(p->>'store_intro','') else store_intro end,updated_at=now() where id=p_workspace returning * into w;
 insert into public.audit_events(workspace_id,actor_user_id,action,entity_type,entity_id,metadata) values(p_workspace,p_actor,'workspace.updated','workspace',p_workspace::text,jsonb_build_object('fields',(select jsonb_agg(k) from jsonb_object_keys(p) k)));
 return jsonb_build_object('ok',true,'workspace',to_jsonb(w)); end $$;

create table public.record_notes(id uuid primary key default gen_random_uuid(),workspace_id uuid not null references public.workspaces(id) on delete cascade,contact_id uuid not null references public.contacts(id) on delete cascade,
 body text not null check(length(body) between 1 and 5000),created_by uuid default auth.uid() references auth.users(id) on delete set null,created_at timestamptz not null default now());
create index record_notes_contact_idx on public.record_notes(workspace_id,contact_id,created_at desc);
insert into public.wsm_role_permissions(resource,role,can_write,can_delete) select 'record_notes',role,true,can_delete from public.wsm_role_permissions where resource='contacts';

-- Deletions and stage changes are recorded with who and when, never with the content.
create function public.wsm_audit_change() returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$ begin
 if tg_op='DELETE' then if exists(select 1 from public.workspaces where id=old.workspace_id) then insert into public.audit_events(workspace_id,actor_user_id,action,entity_type,entity_id) values(old.workspace_id,auth.uid(),'record.deleted',tg_table_name,old.id::text); end if; return old; end if;
 insert into public.audit_events(workspace_id,actor_user_id,action,entity_type,entity_id,metadata) values(new.workspace_id,auth.uid(),'stage.changed',tg_table_name,new.id::text,jsonb_build_object('from',old.stage,'to',new.stage)); return new; end $$;
do $$ declare t text; begin foreach t in array array['contacts','tasks','products','message_templates','opportunities','orders','conversations'] loop execute format('create trigger wsm_audit_delete after delete on public.%I for each row execute function public.wsm_audit_change()',t); end loop; end $$;
create trigger wsm_audit_stage after update on public.opportunities for each row when(old.stage is distinct from new.stage) execute function public.wsm_audit_change();

create function public.wsm_find_duplicates(p_workspace uuid,p_phone text,p_email text,p_except uuid default null) returns jsonb language sql stable set search_path=pg_catalog,public as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name,'phone_e164',phone_e164,'email',email,'stage',stage) order by created_at),'[]') from (select c.* from public.contacts c where c.workspace_id=p_workspace and c.id is distinct from p_except
 and ((public.wsm_phone_key(p_phone,(select country from public.workspaces where id=p_workspace))=c.phone_key) or (nullif(btrim(p_email),'') is not null and lower(c.email)=lower(btrim(p_email)))) order by created_at limit 10) c $$;
create function public.wsm_duplicate_groups(p_workspace uuid) returns jsonb language sql stable set search_path=pg_catalog,public as $$
 select coalesce(jsonb_agg(g),'[]') from (select jsonb_build_object('match',k,'contacts',jsonb_agg(jsonb_build_object('id',id,'name',name,'phone_e164',phone_e164,'email',email,'stage',stage,'created_at',created_at) order by created_at)) g from
 (select '+'||phone_key k,* from public.contacts where workspace_id=p_workspace and phone_key is not null union all select lower(email),* from public.contacts where workspace_id=p_workspace and email<>'') x group by k having count(distinct id)>1 order by k limit 50) y $$;
-- Merging keeps the chosen contact, fills only its empty fields, moves everything linked, then removes the duplicate.
create function public.wsm_merge_contacts(p_workspace uuid,p_actor uuid,p_keep uuid,p_drop uuid) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare k public.contacts; d public.contacts; begin
 if not exists(select 1 from public.workspace_members m join public.wsm_role_permissions r on r.role=m.role and r.resource='contacts' and r.can_delete where m.workspace_id=p_workspace and m.user_id=p_actor) then return jsonb_build_object('ok',false,'code','ROLE_NOT_ALLOWED'); end if;
 perform 1 from public.contacts where workspace_id=p_workspace and id in (p_keep,p_drop) order by id for update;
 select * into k from public.contacts where id=p_keep and workspace_id=p_workspace; select * into d from public.contacts where id=p_drop and workspace_id=p_workspace;
 if k.id is null or d.id is null or p_keep=p_drop then return jsonb_build_object('ok',false,'code','CONTACT_NOT_FOUND'); end if;
 update public.tasks set contact_id=p_keep where contact_id=p_drop; update public.opportunities set contact_id=p_keep where contact_id=p_drop; update public.orders set contact_id=p_keep where contact_id=p_drop;
 update public.record_notes set contact_id=p_keep where contact_id=p_drop; perform public.wsm_merge_more(p_keep,p_drop);
 update public.contacts set phone_e164=coalesce(nullif(k.phone_e164,''),d.phone_e164),email=coalesce(nullif(k.email,''),d.email),organisation=coalesce(nullif(k.organisation,''),d.organisation),department=coalesce(nullif(k.department,''),d.department),
  source=coalesce(nullif(k.source,''),d.source),owner_user_id=coalesce(k.owner_user_id,d.owner_user_id),notes=nullif(concat_ws(E'\n',nullif(k.notes,''),nullif(d.notes,'')),''),
  -- If either record opted out, the person stays opted out.
  consent_status=case when 'opted_out' in (k.consent_status,d.consent_status) then 'opted_out' when k.consent_status='unknown' then d.consent_status else k.consent_status end,
  estimated_value=case when k.estimated_value=0 and k.currency=d.currency then d.estimated_value else k.estimated_value end where id=p_keep;
 delete from public.contacts where id=p_drop;
 insert into public.audit_events(workspace_id,actor_user_id,action,entity_type,entity_id,metadata) values(p_workspace,p_actor,'contact.merged','contacts',p_keep::text,jsonb_build_object('removed',p_drop));
 return jsonb_build_object('ok',true,'id',p_keep); end $$;
create function public.wsm_merge_more(p_keep uuid,p_drop uuid) returns void language plpgsql security definer set search_path=pg_catalog,public as $$
declare c record; kept uuid; begin
 for c in select id,channel from public.conversations where contact_id=p_drop loop select id into kept from public.conversations where contact_id=p_keep and channel=c.channel limit 1;
  if kept is null then update public.conversations set contact_id=p_keep where id=c.id; else update public.messages set conversation_id=kept where conversation_id=c.id; delete from public.conversations where id=c.id; end if; end loop; end $$;

-- WSM-045: paging, sorting and searching happen in the database, under the reader's own access rules.
create function public.wsm_list(p_workspace uuid,p_table text,p_q text default null,p_filters jsonb default '{}',p_sort text default null,p_limit integer default 50,p_offset integer default 0) returns jsonb language plpgsql stable set search_path=pg_catalog,public as $$
declare cols text[]; sorts jsonb; w text:='t.workspace_id=$1'; f record; ord text; total bigint; rows jsonb; pat text; extra text:=''; begin
 cols:=case p_table when 'contacts' then array['name','phone_e164','email','organisation','source'] when 'opportunities' then array['title','notes','source'] when 'tasks' then array['title','details','category'] when 'products' then array['name','sku','category','description']
  when 'message_templates' then array['name','category','body'] when 'orders' then array['order_number','notes'] when 'support_tickets' then array['subject','description'] when 'wsm_documents' then array['number'] when 'audit_events' then array['action','entity_type'] when 'stock_movements' then array['reason'] end;
 if cols is null then raise exception 'Unknown list'; end if;
 for f in select key,value from jsonb_each_text(coalesce(p_filters,'{}')) loop
  if f.key='due' and p_table='tasks' then w:=w||case f.value when 'overdue' then ' and t.due_at<now() and t.status in (''open'',''in_progress'')' when 'open' then ' and t.status in (''open'',''in_progress'')' when 'week' then ' and t.due_at between now() and now()+interval ''7 days'' and t.status in (''open'',''in_progress'')' else '' end;
  elsif f.key='low' and p_table='products' then w:=w||' and t.track_stock and t.stock_quantity<=t.reorder_level';
  elsif f.key='active' and p_table='opportunities' then w:=w||' and t.stage not in (''won'',''lost'')';
  elsif f.key in ('stage','status','priority','category','consent_status','source','contact_id','assigned_to','owner_user_id','product_id','kind','fulfilment','contact_type','track_stock','entity_type','order_id') and exists(select 1 from pg_attribute where attrelid=('public.'||p_table)::regclass and attname=f.key and not attisdropped) then w:=w||format(' and t.%I::text=%L',f.key,f.value); end if; end loop;
 if nullif(btrim(p_q),'') is not null then pat:='%'||replace(replace(replace(btrim(left(p_q,100)),'\','\\'),'%','\%'),'_','\_')||'%';
  w:=w||' and ('||(select string_agg(format('t.%I::text ilike $2',c),' or ') from unnest(cols) c)||case when p_table='contacts' and p_q !~ '[^0-9+() .-]' and length(ltrim(regexp_replace(p_q,'\D','','g'),'0'))>=4 then format(' or t.phone_key like %L','%'||ltrim(regexp_replace(p_q,'\D','','g'),'0')||'%') else '' end
   ||case when p_table in ('opportunities','tasks','orders','support_tickets','wsm_documents') then ' or t.contact_id in (select c.id from public.contacts c where c.workspace_id=$1 and c.name ilike $2)' else '' end||')'; end if;
 ord:=case coalesce(p_sort,'') when 'name' then case when p_table in ('contacts','products','message_templates') then 'lower(t.name)' end when 'due' then case when p_table='tasks' then 't.due_at asc nulls last' end when 'value' then case when p_table in ('contacts','opportunities') then 't.estimated_value desc' end when 'oldest' then 't.created_at asc' end;
 extra:=case when p_table in ('opportunities','tasks','orders','support_tickets','wsm_documents') then '||jsonb_build_object(''contact_name'',(select name from public.contacts c where c.id=t.contact_id))' else '' end||case when p_table in ('opportunities','stock_movements') then '||jsonb_build_object(''product_name'',(select name from public.products p where p.id=t.product_id))' else '' end;
 execute 'select count(*) from public.'||quote_ident(p_table)||' t where '||w into total using p_workspace,pat;
 execute 'select coalesce(jsonb_agg(r),''[]'') from (select to_jsonb(t)'||extra||' r from public.'||quote_ident(p_table)||' t where '||w||' order by '||coalesce(ord,'t.created_at desc')||',t.id limit '||least(greatest(p_limit,1),500)||' offset '||greatest(p_offset,0)||') x' into rows using p_workspace,pat;
 return jsonb_build_object('total',total,'data',rows); end $$;
create function public.wsm_search(p_workspace uuid,p_q text) returns jsonb language plpgsql stable set search_path=pg_catalog,public as $$ declare o jsonb:='{}'; t text; begin
 if length(btrim(coalesce(p_q,'')))<2 then return o; end if; foreach t in array array['contacts','opportunities','tasks','products','message_templates','orders','support_tickets'] loop o:=o||jsonb_build_object(t,public.wsm_list(p_workspace,t,p_q,'{}',null,6,0)); end loop; return o; end $$;

-- Many contacts in one request. Runs with the caller's own rights, one row at a time, so one bad row never spoils the rest.
create function public.wsm_import_contacts(p_workspace uuid,p_rows jsonb) returns jsonb language plpgsql set search_path=pg_catalog,public as $$
declare r jsonb; ctry text; k text; added integer:=0; skipped integer:=0; failed integer:=0; full_plan boolean:=false; begin
 select country into ctry from public.workspaces where id=p_workspace; if ctry is null then raise exception 'You do not have access to the selected workspace.' using errcode='42501'; end if;
 for r in select * from jsonb_array_elements(p_rows) limit 500 loop
  k:=public.wsm_phone_key(r->>'phone_e164',ctry);
  if exists(select 1 from public.contacts where workspace_id=p_workspace and ((k is not null and phone_key=k) or (nullif(r->>'email','') is not null and lower(email)=lower(r->>'email')))) then skipped:=skipped+1; continue; end if;
  if full_plan then failed:=failed+1; continue; end if;
  begin insert into public.contacts(workspace_id,name,phone_e164,email,contact_type,organisation,department,source,stage,estimated_value,currency,consent_status,consent_source,notes) values(p_workspace,r->>'name',r->>'phone_e164',nullif(r->>'email',''),coalesce(r->>'contact_type','individual'),r->>'organisation',r->>'department',r->>'source',coalesce(r->>'stage','new_lead'),coalesce((r->>'estimated_value')::numeric,0),coalesce(r->>'currency','NGN'),coalesce(r->>'consent_status','unknown'),r->>'consent_source',r->>'notes'); added:=added+1;
  exception when insufficient_privilege then raise; when others then failed:=failed+1; if sqlerrm like 'PLAN_LIMIT_REACHED%' then full_plan:=true; end if; end; end loop;
 return jsonb_build_object('added',added,'skipped',skipped,'failed',failed,'limit_reached',full_plan); end $$;

create function public.wsm_permissions(p_workspace uuid,p_actor uuid) returns jsonb language sql stable security definer set search_path=pg_catalog,public as $$
 select jsonb_object_agg(r.resource,jsonb_build_object('write',r.can_write,'delete',r.can_delete)) from public.workspace_members m join public.wsm_role_permissions r on r.role=m.role where m.workspace_id=p_workspace and m.user_id=p_actor $$;

alter table public.record_notes enable row level security; alter table public.user_preferences enable row level security; alter table public.wsm_currencies enable row level security;
create policy record_notes_select on public.record_notes for select to authenticated using(public.is_workspace_member(workspace_id));
create policy record_notes_insert on public.record_notes for insert to authenticated with check(created_by=auth.uid() and public.wsm_can(workspace_id,'record_notes','write'));
create policy record_notes_delete on public.record_notes for delete to authenticated using((created_by=auth.uid() and public.wsm_can(workspace_id,'record_notes','write')) or public.wsm_can(workspace_id,'record_notes','delete'));
create policy own_preferences on public.user_preferences for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy read_currencies on public.wsm_currencies for select to authenticated using(true);
create trigger wsm_guard_links before insert or update on public.record_notes for each row execute function public.wsm_guard_links();
revoke all on public.record_notes,public.user_preferences,public.wsm_currencies from public,anon,authenticated; grant select,insert,delete on public.record_notes to authenticated; grant select,insert,update on public.user_preferences to authenticated; grant select on public.wsm_currencies to authenticated;
grant all on public.record_notes,public.user_preferences,public.wsm_currencies to service_role;
do $$ declare f record; begin for f in select p.oid::regprocedure s,p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('wsm_dial_code','wsm_phone_key','wsm_contact_defaults','wsm_opportunity_defaults','wsm_task_defaults','wsm_check_currency','wsm_update_workspace','wsm_audit_change','wsm_find_duplicates','wsm_duplicate_groups','wsm_merge_contacts','wsm_merge_more','wsm_list','wsm_search','wsm_permissions','wsm_import_contacts')
 loop execute format('revoke all on function %s from public,anon,authenticated',f.s); execute format('grant execute on function %s to service_role',f.s); if f.proname in ('wsm_list','wsm_search','wsm_find_duplicates','wsm_duplicate_groups','wsm_phone_key','wsm_dial_code','wsm_import_contacts') then execute format('grant execute on function %s to authenticated',f.s); end if; end loop; end $$;
commit;
