-- Customer records and sales stages that each business can shape: tags, extra fields, saved groups, its own pipeline stages, forecast and purchase history.
-- Also: one clear affiliate window that starts at the click, and a history of memberships.
begin;
alter table public.contacts add column tags text[] not null default '{}',add column custom jsonb not null default '{}';
alter table public.contacts add constraint contacts_tags_check check(cardinality(tags)<=20),add constraint contacts_custom_check check(jsonb_typeof(custom)='object' and length(custom::text)<=12000);
create index contacts_tags_idx on public.contacts using gin(tags);create index contacts_owner_idx on public.contacts(workspace_id,owner_user_id) where owner_user_id is not null;create index opportunities_close_idx on public.opportunities(workspace_id,expected_close_date) where stage not in ('won','lost');
create table public.contact_fields(id uuid primary key default gen_random_uuid(),workspace_id uuid not null references public.workspaces(id) on delete cascade,label text not null check(length(btrim(label)) between 1 and 60),kind text not null check(kind in ('text','number','date','choice','yes_no')),choices text[] not null default '{}' check(cardinality(choices)<=30),position integer not null default 0,created_at timestamptz not null default now());
create unique index contact_fields_label_idx on public.contact_fields(workspace_id,lower(btrim(label)));
create table public.contact_segments(id uuid primary key default gen_random_uuid(),workspace_id uuid not null references public.workspaces(id) on delete cascade,name text not null check(length(btrim(name)) between 1 and 60),filters jsonb not null default '{}' check(jsonb_typeof(filters)='object' and length(filters::text)<=2000),created_by uuid references auth.users(id) on delete set null default auth.uid(),created_at timestamptz not null default now());
create unique index contact_segments_name_idx on public.contact_segments(workspace_id,lower(btrim(name)));create index contact_segments_by_idx on public.contact_segments(created_by);
-- Only a workspace that changes its stages has rows here. Won and lost always exist; only their names can change.
create table public.pipeline_stages(workspace_id uuid not null references public.workspaces(id) on delete cascade,code text not null check(code ~ '^[a-z0-9_]{2,40}$'),name text not null check(length(btrim(name)) between 1 and 40),position integer not null,probability integer not null default 10 check(probability between 0 and 100),primary key(workspace_id,code));

create function public.wsm_stages(p_workspace uuid) returns jsonb language sql stable security definer set search_path=pg_catalog,public as $$
 select coalesce((select jsonb_agg(jsonb_build_object('code',code,'name',name,'probability',probability,'own',true) order by position) from public.pipeline_stages where workspace_id=p_workspace),
 '[{"code":"new_lead","name":"New lead","probability":10},{"code":"interested","name":"Interested","probability":25},{"code":"qualified","name":"Qualified","probability":40},{"code":"proposal","name":"Proposal","probability":60},{"code":"follow_up","name":"Follow-up","probability":70},{"code":"won","name":"Won","probability":100},{"code":"lost","name":"Lost","probability":0}]'::jsonb) $$;
create function public.wsm_stage_ok(p_workspace uuid,p_code text) returns boolean language sql stable security definer set search_path=pg_catalog,public as $$ select exists(select 1 from jsonb_array_elements(public.wsm_stages(p_workspace)) s where s->>'code'=p_code) $$;
-- A record can only stand at a stage the workspace has. Forms that still send "new_lead" land on the first stage.
create function public.wsm_check_stage() returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$ begin
 if tg_op='UPDATE' and new.stage is not distinct from old.stage then return new; end if;
 perform pg_advisory_xact_lock_shared(hashtextextended('wsm-stages:'||new.workspace_id,0)); -- Waits while somebody saves the list, so no record lands on a stage that is being removed.
 if public.wsm_stage_ok(new.workspace_id,new.stage) then return new; end if;
 if new.stage='new_lead' then new.stage:=public.wsm_stages(new.workspace_id)->0->>'code'; return new; end if;
 raise exception 'That stage is not in this workspace.' using errcode='23514'; end $$;
alter table public.opportunities drop constraint opportunities_stage_check;
create trigger wsm_check_stage before insert or update of stage on public.contacts for each row execute function public.wsm_check_stage();
create trigger wsm_check_stage before insert or update of stage on public.opportunities for each row execute function public.wsm_check_stage();

-- Tags are kept in small letters without doubles. Extra values must fit their field.
create function public.wsm_tidy_contact() returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$ declare k text; v text; f public.contact_fields; clean jsonb:='{}'; begin
 if tg_op='INSERT' or new.tags is distinct from old.tags then select coalesce(array_agg(t order by t),'{}') into new.tags from (select distinct left(lower(btrim(regexp_replace(x,'\s+',' ','g'))),40) t from unnest(new.tags) x where btrim(x)<>'') y; end if;
 if tg_op='INSERT' and new.custom='{}'::jsonb or tg_op='UPDATE' and new.custom is not distinct from old.custom then return new; end if;
 for k,v in select key,btrim(value) from jsonb_each_text(new.custom) loop if v is null or v='' then continue; end if;
  select * into f from public.contact_fields where workspace_id=new.workspace_id and id::text=k; if f.id is null then continue; end if; -- The field was removed meanwhile.
  if f.kind='number' and v !~ '^-?[0-9]{1,15}([.][0-9]{1,6})?$' or f.kind='date' and not (v ~ '^[0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$') or f.kind='choice' and v<>all(f.choices) or f.kind='yes_no' and v not in ('yes','no') or length(v)>500 then raise exception 'Check the extra field “%”: this value is not supported.',f.label using errcode='23514'; end if;
  clean:=clean||jsonb_build_object(k,v); end loop; new.custom:=clean; return new; end $$;
create trigger wsm_tidy_contact before insert or update on public.contacts for each row execute function public.wsm_tidy_contact();
create function public.wsm_segment_limit() returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$ begin perform pg_advisory_xact_lock(hashtextextended('wsm-seg:'||new.workspace_id,0)); if (select count(*) from public.contact_segments where workspace_id=new.workspace_id)>=50 then raise exception 'More than 50 saved groups are not supported.' using errcode='23514'; end if; return new; end $$;
create trigger wsm_segment_limit before insert on public.contact_segments for each row execute function public.wsm_segment_limit();

create function public.wsm_is_manager(p_workspace uuid,p_actor uuid) returns boolean language sql stable security definer set search_path=pg_catalog,public as $$ select exists(select 1 from public.workspace_members where workspace_id=p_workspace and user_id=p_actor and role in ('owner','admin','manager')) $$;
create function public.wsm_save_field(p_workspace uuid,p_actor uuid,p_id uuid,p_label text,p_kind text,p_choices text[]) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$ declare f public.contact_fields; c text[]; begin
 if not public.wsm_is_manager(p_workspace,p_actor) then return jsonb_build_object('ok',false,'code','ROLE_NOT_ALLOWED'); end if; perform pg_advisory_xact_lock(hashtextextended('wsm-field:'||p_workspace,0));
 select coalesce(array_agg(distinct left(btrim(x),60)),'{}') into c from unnest(coalesce(p_choices,'{}')) x where btrim(x)<>''; if p_kind='choice' and cardinality(c)<2 then return jsonb_build_object('ok',false,'code','CHOICES_NEEDED'); end if; if p_kind<>'choice' then c:='{}'; end if;
 if exists(select 1 from public.contact_fields where workspace_id=p_workspace and lower(btrim(label))=lower(btrim(p_label)) and id is distinct from p_id) then return jsonb_build_object('ok',false,'code','FIELD_EXISTS'); end if;
 if p_id is null then if (select count(*) from public.contact_fields where workspace_id=p_workspace)>=20 then return jsonb_build_object('ok',false,'code','FIELD_LIMIT'); end if;
  insert into public.contact_fields(workspace_id,label,kind,choices,position) values(p_workspace,btrim(p_label),p_kind,c,(select coalesce(max(position),0)+1 from public.contact_fields where workspace_id=p_workspace)) returning * into f;
 else update public.contact_fields set label=btrim(p_label),choices=case when kind='choice' then c else choices end where id=p_id and workspace_id=p_workspace and kind=p_kind returning * into f; if f.id is null then return jsonb_build_object('ok',false,'code','FIELD_NOT_FOUND'); end if; end if;
 insert into public.audit_events(workspace_id,actor_user_id,action,entity_type,entity_id) values(p_workspace,p_actor,'contact_field.saved','contact_fields',f.id::text); return jsonb_build_object('ok',true,'id',f.id); end $$;
create function public.wsm_delete_field(p_workspace uuid,p_actor uuid,p_id uuid) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$ declare n integer; begin
 if not public.wsm_is_manager(p_workspace,p_actor) then return jsonb_build_object('ok',false,'code','ROLE_NOT_ALLOWED'); end if; delete from public.contact_fields where id=p_id and workspace_id=p_workspace; if not found then return jsonb_build_object('ok',false,'code','FIELD_NOT_FOUND'); end if;
 update public.contacts set custom=custom-p_id::text where workspace_id=p_workspace and custom ? p_id::text; get diagnostics n=row_count; insert into public.audit_events(workspace_id,actor_user_id,action,entity_type,entity_id,metadata) values(p_workspace,p_actor,'contact_field.deleted','contact_fields',p_id::text,jsonb_build_object('contacts',n)); return jsonb_build_object('ok',true,'contacts',n); end $$;
-- The whole list is saved at once. Records at a removed stage move to the stage the person chose; nothing is lost and no automation starts.
create function public.wsm_save_stages(p_workspace uuid,p_actor uuid,p_stages jsonb,p_move text default null) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$ declare s jsonb; i integer:=0; codes text[]:='{}'; names text[]:='{}'; c text; gone text[]; n bigint; label text; begin
 if not public.wsm_is_manager(p_workspace,p_actor) then return jsonb_build_object('ok',false,'code','ROLE_NOT_ALLOWED'); end if; perform pg_advisory_xact_lock(hashtextextended('wsm-stages:'||p_workspace,0));
 if jsonb_typeof(p_stages)<>'array' or jsonb_array_length(p_stages) not between 3 and 14 then return jsonb_build_object('ok',false,'code','STAGE_COUNT'); end if;
 create temp table if not exists wsm_new_stages(code text,name text,position integer,probability integer) on commit drop; truncate wsm_new_stages;
 for s in select * from jsonb_array_elements(p_stages) loop i:=i+1; c:=s->>'code'; label:=btrim(regexp_replace(coalesce(s->>'name',''),'\s+',' ','g'));
  if length(label) not between 1 and 40 or lower(label)=any(names) then return jsonb_build_object('ok',false,'code','STAGE_NAMES'); end if;
  if c is null then c:='s_'||substr(md5(random()::text||clock_timestamp()::text||i),1,10); elsif not public.wsm_stage_ok(p_workspace,c) or c=any(codes) then return jsonb_build_object('ok',false,'code','STAGE_UNKNOWN'); end if;
  codes:=codes||c; names:=names||lower(label); insert into wsm_new_stages values(c,label,case c when 'won' then 98 when 'lost' then 99 else i end,case c when 'won' then 100 when 'lost' then 0 else least(greatest(coalesce((s->>'probability')::integer,10),0),100) end); end loop;
 if not (codes @> array['won','lost']) then return jsonb_build_object('ok',false,'code','STAGE_COUNT'); end if;
 select array_agg(x->>'code') into gone from jsonb_array_elements(public.wsm_stages(p_workspace)) x where not (x->>'code'=any(codes));
 if gone is not null then select (select count(*) from public.contacts where workspace_id=p_workspace and stage=any(gone))+(select count(*) from public.opportunities where workspace_id=p_workspace and stage=any(gone)) into n;
  if n>0 and (p_move is null or not p_move=any(codes) or p_move in ('won','lost')) then return jsonb_build_object('ok',false,'code','STAGE_IN_USE','count',n); end if; end if;
 delete from public.pipeline_stages where workspace_id=p_workspace; insert into public.pipeline_stages(workspace_id,code,name,position,probability) select p_workspace,code,name,position,probability from wsm_new_stages;
 if gone is not null then perform set_config('wsm.moving_stage','1',true); if n>0 then update public.contacts set stage=p_move where workspace_id=p_workspace and stage=any(gone); update public.opportunities set stage=p_move where workspace_id=p_workspace and stage=any(gone); end if; update public.automation_rules set stage=coalesce(p_move,codes[1]) where workspace_id=p_workspace and stage=any(gone); perform set_config('wsm.moving_stage','',true); end if;
 insert into public.audit_events(workspace_id,actor_user_id,action,entity_type,metadata) values(p_workspace,p_actor,'pipeline_stages.saved','pipeline_stages',jsonb_build_object('stages',to_jsonb(names),'moved',coalesce(n,0))); return jsonb_build_object('ok',true,'stages',public.wsm_stages(p_workspace),'moved',coalesce(n,0)); end $$;

create function public.wsm_tags(p_workspace uuid) returns jsonb language sql stable security definer set search_path=pg_catalog,public as $$ select coalesce(jsonb_agg(jsonb_build_object('tag',tag,'n',n) order by n desc,tag),'[]') from (select tag,count(*) n from public.contacts,unnest(tags) tag where workspace_id=p_workspace and tags<>'{}' group by 1 order by 2 desc,1 limit 200) x $$;
-- Everything one customer bought and everything that happened, newest first. Currencies stay apart.
create function public.wsm_contact_history(p_workspace uuid,p_contact uuid) returns jsonb language sql stable security definer set search_path=pg_catalog,public as $$ select jsonb_build_object(
 'purchases',(select coalesce(jsonb_agg(x order by paid desc),'[]') from (select currency,count(*) filter(where status='paid') orders,coalesce(sum(amount) filter(where status='paid'),0) paid,coalesce(sum(amount) filter(where status='pending' and fulfilment<>'cancelled'),0) unpaid,coalesce(sum(amount) filter(where status='refunded'),0) refunded,min(paid_at) filter(where status='paid') first_at,max(paid_at) filter(where status='paid') last_at from public.orders where workspace_id=p_workspace and contact_id=p_contact group by 1) x),
 'items',(select coalesce(jsonb_agg(x),'[]') from (select i.name,sum(i.quantity) quantity,max(o.paid_at) last_at from public.order_items i join public.orders o on o.id=i.order_id where o.workspace_id=p_workspace and o.contact_id=p_contact and o.status='paid' group by 1 order by 2 desc,1 limit 10) x),
 'events',(select coalesce(jsonb_agg(x order by at desc),'[]') from (select * from ((select 'note' kind,left(body,160) label,created_by actor,created_at at from public.record_notes where workspace_id=p_workspace and contact_id=p_contact order by created_at desc limit 40) union all (select case when status='done' then 'task_done' else 'task' end,title,assigned_to,coalesce(completed_at,created_at) from public.tasks where workspace_id=p_workspace and contact_id=p_contact order by created_at desc limit 40) union all (select case when stage in ('won','lost') then stage else 'opportunity' end,title,owner_user_id,coalesce(closed_at,created_at) from public.opportunities where workspace_id=p_workspace and contact_id=p_contact order by created_at desc limit 40) union all (select case when status='paid' then 'order_paid' else 'order' end,'Order '||coalesce(order_number::text,''),null::uuid,coalesce(paid_at,created_at) from public.orders where workspace_id=p_workspace and contact_id=p_contact order by created_at desc limit 40) union all (select 'ticket',subject,assigned_to,created_at from public.support_tickets where workspace_id=p_workspace and contact_id=p_contact order by created_at desc limit 40) union all (select 'message_'||m.direction,left(coalesce(m.body,''),120),m.sent_by,m.created_at from public.messages m join public.conversations v on v.id=m.conversation_id where m.workspace_id=p_workspace and v.contact_id=p_contact order by m.created_at desc limit 40)) u order by at desc limit 60) x)) $$;
-- What open opportunities may bring, by the month in which a decision is expected. Weighted means value times the chance of winning.
create function public.wsm_forecast(p_workspace uuid,p_timezone text default null) returns jsonb language plpgsql stable security definer set search_path=pg_catalog,public as $$ declare tz text; d date; begin
 tz:=(select timezone from public.workspaces where id=p_workspace); begin if p_timezone ~ '^[A-Za-z]' and now() at time zone p_timezone is not null then tz:=p_timezone; end if; exception when invalid_parameter_value then null; end; d:=(now() at time zone tz)::date;
 return jsonb_build_object('today',d,'months',(select jsonb_agg(to_char(g,'YYYY-MM') order by g) from generate_series(date_trunc('month',d::timestamp),date_trunc('month',d::timestamp)+interval '5 months',interval '1 month') g),
 'rows',(select coalesce(jsonb_agg(x),'[]') from (select currency,case when expected_close_date is null then 'none' when expected_close_date<d then 'late' when expected_close_date>=date_trunc('month',d::timestamp)+interval '6 months' then 'later' else to_char(expected_close_date,'YYYY-MM') end "month",count(*) n,sum(estimated_value) value,round(sum(estimated_value*probability/100.0),2) weighted from public.opportunities where workspace_id=p_workspace and stage not in ('won','lost') group by 1,2) x),
 'people',(select coalesce(jsonb_agg(x order by weighted desc),'[]') from (select owner_user_id,currency,count(*) filter(where stage not in ('won','lost')) n,coalesce(sum(estimated_value) filter(where stage not in ('won','lost')),0) value,round(coalesce(sum(estimated_value*probability/100.0) filter(where stage not in ('won','lost')),0),2) weighted,coalesce(sum(estimated_value) filter(where stage='won' and closed_at>now()-interval '90 days'),0) won_90d,count(*) filter(where stage='won' and closed_at>now()-interval '90 days') won_n,count(*) filter(where stage='lost' and closed_at>now()-interval '90 days') lost_n from public.opportunities where workspace_id=p_workspace and (stage not in ('won','lost') or closed_at>now()-interval '90 days') group by 1,2) x),
 'late',(select coalesce(jsonb_agg(x),'[]') from (select o.id,o.title,o.estimated_value value,o.currency,o.expected_close_date,o.owner_user_id,c.name contact_name from public.opportunities o left join public.contacts c on c.id=o.contact_id where o.workspace_id=p_workspace and o.stage not in ('won','lost') and o.expected_close_date<d order by o.expected_close_date limit 20) x)); end $$;

-- The affiliate window now has one meaning: days from the click on the link to the first purchase. Before, the click and the new account each started their own window.
alter table public.site_signups add column clicked_at timestamptz;
drop function public.site_welcome(uuid,text,text);
CREATE OR REPLACE FUNCTION public.wsm_list(p_workspace uuid, p_table text, p_q text DEFAULT NULL::text, p_filters jsonb DEFAULT '{}'::jsonb, p_sort text DEFAULT NULL::text, p_limit integer DEFAULT 50, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare cols text[]; sorts jsonb; w text:='t.workspace_id=$1'; f record; ord text; total bigint; rows jsonb; pat text; extra text:=''; begin
 cols:=case p_table when 'contacts' then array['name','phone_e164','email','organisation','source','tags'] when 'opportunities' then array['title','notes','source'] when 'tasks' then array['title','details','category'] when 'products' then array['name','sku','category','description']
  when 'message_templates' then array['name','category','body'] when 'orders' then array['order_number','notes'] when 'support_tickets' then array['subject','description'] when 'wsm_documents' then array['number'] when 'audit_events' then array['action','entity_type'] when 'stock_movements' then array['reason'] end;
 if cols is null then raise exception 'Unknown list'; end if;
 for f in select key,value from jsonb_each_text(coalesce(p_filters,'{}')) loop
  if f.key='due' and p_table='tasks' then w:=w||case f.value when 'overdue' then ' and t.due_at<now() and t.status in (''open'',''in_progress'')' when 'open' then ' and t.status in (''open'',''in_progress'')' when 'week' then ' and t.due_at between now() and now()+interval ''7 days'' and t.status in (''open'',''in_progress'')' else '' end;
  elsif f.key='tag' and p_table='contacts' then w:=w||format(' and t.tags @> array[%L]::text[]',lower(btrim(f.value)));
  elsif f.key='quiet' and p_table='contacts' and f.value ~ '^[0-9]{1,3}$' then w:=w||format(' and coalesce(t.last_contact_at,t.created_at)<now()-make_interval(days=>%s)',f.value);
  elsif f.key='added' and p_table='contacts' and f.value ~ '^[0-9]{1,3}$' then w:=w||format(' and t.created_at>=now()-make_interval(days=>%s)',f.value);
  elsif f.key ~ '^cf_[0-9a-f-]{36}$' and p_table='contacts' then w:=w||format(' and lower(t.custom->>%L)=lower(%L)',substr(f.key,4),f.value);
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
 return jsonb_build_object('total',total,'data',rows); end $function$;

CREATE OR REPLACE FUNCTION public.wsm_bulk(p_workspace uuid, p_table text, p_ids uuid[], p_action text, p_value text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'public'
AS $function$ declare n integer; begin
 if coalesce(cardinality(p_ids),0) not between 1 and 200 then return jsonb_build_object('ok',false,'code','BULK_SIZE'); end if;
 if p_table not in ('contacts','opportunities','tasks') then return jsonb_build_object('ok',false,'code','BULK_NOT_AVAILABLE'); end if;
 if not public.wsm_can(p_workspace,p_table,case when p_action='delete' then 'delete' else 'write' end) then return jsonb_build_object('ok',false,'code','ROLE_NOT_ALLOWED'); end if;
 if p_action='delete' then execute format('delete from public.%I where workspace_id=$1 and id=any($2)',p_table) using p_workspace,p_ids;
 elsif p_action='stage' and p_table in ('contacts','opportunities') then if p_value is null or not (exists(select 1 from public.pipeline_stages where workspace_id=p_workspace and code=p_value) or p_value in ('new_lead','interested','qualified','proposal','follow_up','won','lost') and not exists(select 1 from public.pipeline_stages where workspace_id=p_workspace)) then return jsonb_build_object('ok',false,'code','INVALID_STATUS'); end if;
  execute format('update public.%I set stage=$3 where workspace_id=$1 and id=any($2)',p_table) using p_workspace,p_ids,p_value;
 elsif p_action='status' and p_table='tasks' then if p_value is null or p_value not in ('open','in_progress','done','cancelled') then return jsonb_build_object('ok',false,'code','INVALID_STATUS'); end if; update public.tasks set status=p_value where workspace_id=p_workspace and id=any(p_ids);
 elsif p_action='assign' and p_table='tasks' then update public.tasks set assigned_to=nullif(p_value,'')::uuid where workspace_id=p_workspace and id=any(p_ids);
 elsif p_action='assign' and p_table in ('contacts','opportunities') then execute format('update public.%I set owner_user_id=$3 where workspace_id=$1 and id=any($2)',p_table) using p_workspace,p_ids,nullif(p_value,'')::uuid;
 elsif p_action='tag' and p_table='contacts' and nullif(btrim(p_value),'') is not null then update public.contacts set tags=tags||p_value where workspace_id=p_workspace and id=any(p_ids);
 elsif p_action='untag' and p_table='contacts' and nullif(btrim(p_value),'') is not null then update public.contacts set tags=array_remove(tags,lower(btrim(p_value))) where workspace_id=p_workspace and id=any(p_ids);
 else return jsonb_build_object('ok',false,'code','BULK_NOT_AVAILABLE'); end if;
 get diagnostics n=row_count; return jsonb_build_object('ok',true,'changed',n); end $function$;

CREATE OR REPLACE FUNCTION public.wsm_import_contacts(p_workspace uuid, p_rows jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare r jsonb; ctry text; k text; added integer:=0; skipped integer:=0; failed integer:=0; full_plan boolean:=false; begin
 select country into ctry from public.workspaces where id=p_workspace; if ctry is null then raise exception 'You do not have access to the selected workspace.' using errcode='42501'; end if;
 for r in select * from jsonb_array_elements(p_rows) limit 500 loop
  k:=public.wsm_phone_key(r->>'phone_e164',ctry);
  if exists(select 1 from public.contacts where workspace_id=p_workspace and ((k is not null and phone_key=k) or (nullif(r->>'email','') is not null and lower(email)=lower(r->>'email')))) then skipped:=skipped+1; continue; end if;
  if full_plan then failed:=failed+1; continue; end if;
  begin insert into public.contacts(workspace_id,name,phone_e164,email,contact_type,organisation,department,source,stage,estimated_value,currency,consent_status,consent_source,notes,tags,custom) values(p_workspace,r->>'name',r->>'phone_e164',nullif(r->>'email',''),coalesce(r->>'contact_type','individual'),r->>'organisation',r->>'department',r->>'source',coalesce(r->>'stage','new_lead'),coalesce((r->>'estimated_value')::numeric,0),coalesce(r->>'currency','NGN'),coalesce(r->>'consent_status','unknown'),r->>'consent_source',r->>'notes',coalesce((select array_agg(x) from jsonb_array_elements_text(case when jsonb_typeof(r->'tags')='array' then r->'tags' else '[]' end) x),'{}'),case when jsonb_typeof(r->'custom')='object' then r->'custom' else '{}' end); added:=added+1;
  exception when insufficient_privilege then raise; when others then failed:=failed+1; if sqlerrm like 'PLAN_LIMIT_REACHED%' then full_plan:=true; end if; end; end loop;
 return jsonb_build_object('added',added,'skipped',skipped,'failed',failed,'limit_reached',full_plan); end $function$;

CREATE OR REPLACE FUNCTION public.wsm_merge_contacts(p_workspace uuid, p_actor uuid, p_keep uuid, p_drop uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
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
  tags=(select coalesce(array_agg(x),'{}') from (select unnest(k.tags||d.tags) x limit 20) y),custom=d.custom||k.custom,
  estimated_value=case when k.estimated_value=0 and k.currency=d.currency then d.estimated_value else k.estimated_value end where id=p_keep;
 delete from public.contacts where id=p_drop;
 insert into public.audit_events(workspace_id,actor_user_id,action,entity_type,entity_id,metadata) values(p_workspace,p_actor,'contact.merged','contacts',p_keep::text,jsonb_build_object('removed',p_drop));
 return jsonb_build_object('ok',true,'id',p_keep); end $function$;

CREATE OR REPLACE FUNCTION public.wsm_automate()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare r public.automation_rules; ev text; n jsonb:=to_jsonb(new); label text; tid uuid; begin
 if current_setting('wsm.moving_stage',true)='1' then return null; end if; -- Renaming or removing a stage is not a sale moving forward.
 ev:=case tg_table_name when 'contacts' then 'contact_added' when 'opportunities' then 'opportunity_stage' when 'orders' then 'order_paid' else 'ticket_opened' end;
 if not exists(select 1 from public.automation_rules where workspace_id=new.workspace_id and event=ev and enabled) or public.wsm_workspace_tier(new.workspace_id)<2 then return null; end if;
 -- {name} is the customer's name; without a customer, whatever best names the record.
 label:=coalesce(n->>'name',(select name from public.contacts where id=(n->>'contact_id')::uuid),n->>'title',n->>'subject','order '||(n->>'order_number'),'this order');
 for r in select * from public.automation_rules where workspace_id=new.workspace_id and event=ev and enabled and (ev<>'opportunity_stage' or stage is null or stage=n->>'stage') loop
  begin
   insert into public.tasks(workspace_id,contact_id,title,priority,due_at,assigned_to,category) values(new.workspace_id,case when tg_table_name='contacts' then new.id else (n->>'contact_id')::uuid end,left(replace(r.task_title,'{name}',label),220),r.priority,now()+make_interval(days=>r.days),(select user_id from public.workspace_members where workspace_id=new.workspace_id and user_id=r.assign_to),'automation') returning id into tid;
   insert into public.automation_runs(workspace_id,rule_id,task_id,ok) values(new.workspace_id,r.id,tid,true);
  exception when others then insert into public.automation_runs(workspace_id,rule_id,ok,detail) values(new.workspace_id,r.id,false,case when sqlerrm like 'PLAN_LIMIT_REACHED%' then 'The plan''s task limit was reached.' else 'The task could not be created.' end); end; end loop; return null; end $function$;

CREATE OR REPLACE FUNCTION public.com_accrue(p_order uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$ declare o public.wsm_billing_orders; s public.site_signups; r public.site_referrers; v jsonb; pct numeric; prem boolean; why text; amt bigint; cid uuid; first_at timestamptz; vat numeric; base bigint; begin
 select * into o from public.wsm_billing_orders where id=p_order; if o.status<>'paid' or o.amount_kobo=0 or o.user_id is null or o.line='affiliate' then return; end if; -- No commission for recruiting affiliates.
 select value into v from public.com_settings where key='affiliate'; if not coalesce((v->>'open')::boolean,false) or v->>'hold_days' is null or v->>'earn_months' is null or v->>'attribution_days' is null then return; end if;
 select * into s from public.site_signups where user_id=o.user_id and status in ('counted','held'); if s.code is null then return; end if; select * into r from public.site_referrers where code=s.code and kind='affiliate' and status='active';
 if r.user_id is null or r.user_id=o.user_id or r.approved_at is null or s.created_at<r.approved_at then return; end if;
 select min(p.paid_at) into first_at from public.com_commissions c join public.wsm_billing_orders p on p.id=c.order_id where p.user_id=o.user_id and c.affiliate_user_id=r.user_id and c.status<>'reversed';
 if first_at is null and o.paid_at>coalesce(s.clicked_at,s.created_at)+make_interval(days=>(v->>'attribution_days')::integer) or first_at is not null and o.paid_at>first_at+make_interval(months=>(v->>'earn_months')::integer) then return; end if;
 select exists(select 1 from public.com_grants g where g.user_id=r.user_id and g.kind='affiliate' and public.com_live(g)) into prem;
 select percent into pct from public.com_rates where (affiliate_user_id=r.user_id or affiliate_user_id is null) and line in ('all',o.line) and audience in ('all',case when prem then 'premium' else 'standard' end) and valid_from<=now() and (valid_until is null or valid_until>now()) order by affiliate_user_id is null,line='all',audience='all',valid_from desc,created_at desc limit 1; if pct is null then return; end if;
 why:=case when s.status='held' then 'signup' when exists(select 1 from public.workspace_members a join public.workspace_members b on b.workspace_id=a.workspace_id where a.user_id=o.user_id and b.user_id=r.user_id) then 'workspace' when exists(select 1 from public.site_bans where user_id=o.user_id) then 'banned' end;
 vat:=coalesce((o.terms->'seller'->>'vat_percent')::numeric,case when o.line='saas' then (select (value->>'vat_percent')::numeric from public.com_settings where key='seller') end,0); base:=round(o.amount_kobo*100/(100+vat)); amt:=floor(base*pct/100); insert into public.com_commissions(affiliate_user_id,order_id,line,base_kobo,percent,amount_kobo,live,status,held_for,due_at) values(r.user_id,o.id,o.line,base,pct,amt,o.live,case when why is null then 'pending' else 'held' end,why,coalesce(o.paid_at,now())+make_interval(days=>(v->>'hold_days')::integer)) on conflict(order_id) do nothing returning id into cid;
 if cid is not null then insert into public.com_commission_entries(commission_id,kind,amount_kobo) values(cid,'earned',amt); end if; end $function$;

CREATE OR REPLACE FUNCTION public.com_library(p_user uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$ with r as (select public.com_rank(p_user) rank)
 select jsonb_build_object('rank',(select rank from r),'tier',(select jsonb_build_object('code',code,'title',title,'benefits',benefits,'downloads_per_month',downloads_per_month,'reports_per_month',reports_per_month) from public.com_tiers where rank=(select rank from r)),
 'used',jsonb_build_object('downloads',(select count(*) from public.com_downloads where user_id=p_user and what='file' and through='membership' and at>=date_trunc('month',now())),'reports',(select count(*) from public.com_downloads where user_id=p_user and what='report' and through='membership' and at>=date_trunc('month',now()))),
 'access',(select coalesce(jsonb_agg(jsonb_build_object('kind',g.kind,'level',g.level,'title',coalesce(c.title,p.title,b.name),'business_id',g.business_id,'starts_at',g.starts_at,'ends_at',g.ends_at,'live',public.com_live(g),'stopped',g.stopped_at is not null,'gift',g.order_id is null) order by g.starts_at),'[]') from public.com_grants g left join public.com_courses c on c.id=g.course_id left join public.com_products p on p.id=g.product_id left join public.site_businesses b on b.id=g.business_id where g.user_id=p_user and g.status='active' and (g.ends_at is null or g.ends_at>now())),
 'history',(select coalesce(jsonb_agg(x order by ended_at desc),'[]') from (select g.kind,g.level,coalesce(c.title,p.title,b.name) title,g.starts_at,coalesce(g.ends_at,g.stopped_at) ended_at,case when g.status<>'active' then 'stopped' else 'ended' end how from public.com_grants g left join public.com_courses c on c.id=g.course_id left join public.com_products p on p.id=g.product_id left join public.site_businesses b on b.id=g.business_id where g.user_id=p_user and (g.status<>'active' or g.ends_at<=now()) order by g.ends_at desc nulls last limit 50) x),
 'courses',(select coalesce(jsonb_agg(jsonb_build_object('slug',c.slug,'title',c.title,'summary',c.summary,'min_rank',c.min_rank,'open',public.com_owns(p_user,c.id,null) or c.status='published' and c.min_rank<=(select rank from r),'lessons',(select count(*) from public.com_lessons l where l.course_id=c.id),'done',(select count(*) from public.com_lessons l join public.com_progress d on d.lesson_id=l.id and d.user_id=p_user where l.course_id=c.id)) order by c.title),'[]') from public.com_courses c where c.status='published' or public.com_owns(p_user,c.id,null)),
 'products',(select coalesce(jsonb_agg(jsonb_build_object('slug',p.slug,'title',p.title,'kind',p.kind,'summary',p.summary,'tool_slug',p.tool_slug,'min_rank',p.min_rank,'open',public.com_owns(p_user,null,p.id) or p.status='published' and p.min_rank<=(select rank from r)) order by p.title),'[]') from public.com_products p where p.status='published' or public.com_owns(p_user,null,p.id)),
 'orders',(select coalesce(jsonb_agg(jsonb_build_object('reference',o.reference,'line',o.line,'title',coalesce(o.terms->>'title',pl.label),'amount_kobo',o.amount_kobo,'refunded_kobo',o.refunded_kobo,'status',o.status,'live',o.live,'invoice_no',o.invoice_no,'paid_at',o.paid_at,'refund_days',o.terms->'refund_days','refund_requested_at',o.refund_requested_at) order by o.created_at desc),'[]') from (select * from public.wsm_billing_orders where user_id=p_user and status<>'pending' order by created_at desc limit 100) o left join public.wsm_plans pl on pl.code=o.product_code)) $function$;
CREATE OR REPLACE FUNCTION public.site_welcome(p_user uuid, p_code text, p_network text, p_clicked timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare r public.site_referrers; born timestamptz; st text:='none'; why text; begin
 select created_at into born from auth.users where id=p_user; if born is null then return jsonb_build_object('ok',false); end if;
 if exists(select 1 from public.site_signups where user_id=p_user) then return jsonb_build_object('ok',true,'new',false); end if;
 if born<now()-interval '7 days' then insert into public.site_signups(user_id,status,reason,created_at) values(p_user,'none','Older account',born) on conflict do nothing; return jsonb_build_object('ok',true,'new',false); end if;
 select * into r from public.site_referrers where code=lower(btrim(p_code)) and status='active';
 if r.user_id is not null then perform pg_advisory_xact_lock(hashtextextended('wsm-ref:'||coalesce(p_network,r.code),0));
  if r.user_id=p_user then st:='refused'; why:='Own link'; elsif exists(select 1 from public.workspace_members a join public.workspace_members b on b.workspace_id=a.workspace_id where a.user_id=p_user and b.user_id=r.user_id) then st:='refused'; why:='Already in the same workspace';
  elsif p_network is not null and (select count(*) from public.site_signups where network_day=p_network)>=2 then st:='held'; why:='Several new accounts from one network on one day';
  elsif (select count(*) from public.site_signups where code=r.code and created_at>now()-interval '1 day')>=20 then st:='held'; why:='Unusually many in one day'; else st:='counted'; end if; end if;
 insert into public.site_signups(user_id,code,status,reason,network_day,clicked_at) values(p_user,r.code,st,why,case when r.user_id is not null then p_network end,case when r.user_id is not null and p_clicked<now() then greatest(p_clicked,now()-interval '730 days') end) on conflict do nothing;
 return jsonb_build_object('ok',true,'new',true); end $function$;

do $$ declare f record; t text; begin foreach t in array array['contact_fields','contact_segments','pipeline_stages'] loop execute format('alter table public.%I enable row level security',t); execute format('revoke all on public.%I from public,anon,authenticated',t); execute format('grant select on public.%I to authenticated',t); execute format('grant all on public.%I to service_role',t); execute format('create policy %I on public.%I for select to authenticated using (workspace_id in (select public.wsm_my_workspaces()))',t||'_select',t); end loop;
 for f in select p.oid::regprocedure s,p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('wsm_stages','wsm_stage_ok','wsm_check_stage','wsm_tidy_contact','wsm_segment_limit','wsm_is_manager','wsm_save_field','wsm_delete_field','wsm_save_stages','wsm_tags','wsm_contact_history','wsm_forecast','site_welcome') loop execute format('revoke all on function %s from public,anon,authenticated',f.s); execute format('grant execute on function %s to service_role',f.s); end loop; end $$;
grant insert(workspace_id,name,filters),update(name,filters),delete on public.contact_segments to authenticated;
create policy contact_segments_insert on public.contact_segments for insert to authenticated with check(public.wsm_can(workspace_id,'contacts','write'));
create policy contact_segments_update on public.contact_segments for update to authenticated using(public.wsm_can(workspace_id,'contacts','write')) with check(public.wsm_can(workspace_id,'contacts','write'));
create policy contact_segments_delete on public.contact_segments for delete to authenticated using(public.wsm_can(workspace_id,'contacts','write'));
commit;
