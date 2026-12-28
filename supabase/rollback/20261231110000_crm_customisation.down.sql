begin;
do $$ begin if exists(select 1 from public.contact_fields) or exists(select 1 from public.contact_segments) or exists(select 1 from public.pipeline_stages) or exists(select 1 from public.contacts where tags<>'{}') or exists(select 1 from public.site_signups where clicked_at is not null) then raise exception 'Tags, extra fields, saved groups or own stages are in use. Fix forward instead.'; end if; end $$;
drop trigger wsm_check_stage on public.contacts;drop trigger wsm_check_stage on public.opportunities;drop trigger wsm_tidy_contact on public.contacts;
alter table public.opportunities add constraint opportunities_stage_check check(stage in ('new_lead','interested','qualified','proposal','follow_up','won','lost'));
CREATE OR REPLACE FUNCTION public.wsm_list(p_workspace uuid, p_table text, p_q text DEFAULT NULL::text, p_filters jsonb DEFAULT '{}'::jsonb, p_sort text DEFAULT NULL::text, p_limit integer DEFAULT 50, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'public'
AS $function$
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
 elsif p_action='stage' and p_table in ('contacts','opportunities') then if p_value is null or p_value not in ('new_lead','interested','qualified','proposal','follow_up','won','lost') then return jsonb_build_object('ok',false,'code','INVALID_STATUS'); end if;
  execute format('update public.%I set stage=$3 where workspace_id=$1 and id=any($2)',p_table) using p_workspace,p_ids,p_value;
 elsif p_action='status' and p_table='tasks' then if p_value is null or p_value not in ('open','in_progress','done','cancelled') then return jsonb_build_object('ok',false,'code','INVALID_STATUS'); end if; update public.tasks set status=p_value where workspace_id=p_workspace and id=any(p_ids);
 elsif p_action='assign' and p_table='tasks' then update public.tasks set assigned_to=nullif(p_value,'')::uuid where workspace_id=p_workspace and id=any(p_ids);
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
  begin insert into public.contacts(workspace_id,name,phone_e164,email,contact_type,organisation,department,source,stage,estimated_value,currency,consent_status,consent_source,notes) values(p_workspace,r->>'name',r->>'phone_e164',nullif(r->>'email',''),coalesce(r->>'contact_type','individual'),r->>'organisation',r->>'department',r->>'source',coalesce(r->>'stage','new_lead'),coalesce((r->>'estimated_value')::numeric,0),coalesce(r->>'currency','NGN'),coalesce(r->>'consent_status','unknown'),r->>'consent_source',r->>'notes'); added:=added+1;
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
 if first_at is null and o.paid_at>s.created_at+make_interval(days=>(v->>'attribution_days')::integer) or first_at is not null and o.paid_at>first_at+make_interval(months=>(v->>'earn_months')::integer) then return; end if;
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
 'courses',(select coalesce(jsonb_agg(jsonb_build_object('slug',c.slug,'title',c.title,'summary',c.summary,'min_rank',c.min_rank,'open',public.com_owns(p_user,c.id,null) or c.status='published' and c.min_rank<=(select rank from r),'lessons',(select count(*) from public.com_lessons l where l.course_id=c.id),'done',(select count(*) from public.com_lessons l join public.com_progress d on d.lesson_id=l.id and d.user_id=p_user where l.course_id=c.id)) order by c.title),'[]') from public.com_courses c where c.status='published' or public.com_owns(p_user,c.id,null)),
 'products',(select coalesce(jsonb_agg(jsonb_build_object('slug',p.slug,'title',p.title,'kind',p.kind,'summary',p.summary,'tool_slug',p.tool_slug,'min_rank',p.min_rank,'open',public.com_owns(p_user,null,p.id) or p.status='published' and p.min_rank<=(select rank from r)) order by p.title),'[]') from public.com_products p where p.status='published' or public.com_owns(p_user,null,p.id)),
 'orders',(select coalesce(jsonb_agg(jsonb_build_object('reference',o.reference,'line',o.line,'title',coalesce(o.terms->>'title',pl.label),'amount_kobo',o.amount_kobo,'refunded_kobo',o.refunded_kobo,'status',o.status,'live',o.live,'invoice_no',o.invoice_no,'paid_at',o.paid_at,'refund_days',o.terms->'refund_days','refund_requested_at',o.refund_requested_at) order by o.created_at desc),'[]') from (select * from public.wsm_billing_orders where user_id=p_user and status<>'pending' order by created_at desc limit 100) o left join public.wsm_plans pl on pl.code=o.product_code)) $function$;
drop function public.site_welcome(uuid,text,text,timestamptz);
CREATE FUNCTION public.site_welcome(p_user uuid, p_code text, p_network text)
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
 insert into public.site_signups(user_id,code,status,reason,network_day) values(p_user,r.code,st,why,case when r.user_id is not null then p_network end) on conflict do nothing;
 return jsonb_build_object('ok',true,'new',true); end $function$;
revoke all on function public.site_welcome(uuid,text,text) from public,anon,authenticated;grant execute on function public.site_welcome(uuid,text,text) to service_role;
alter table public.site_signups drop column clicked_at;
drop table public.contact_segments,public.contact_fields,public.pipeline_stages;
drop function public.wsm_stages(uuid),public.wsm_stage_ok(uuid,text),public.wsm_check_stage(),public.wsm_tidy_contact(),public.wsm_segment_limit(),public.wsm_is_manager(uuid,uuid),public.wsm_save_field(uuid,uuid,uuid,text,text,text[]),public.wsm_delete_field(uuid,uuid,uuid),public.wsm_save_stages(uuid,uuid,jsonb,text),public.wsm_tags(uuid),public.wsm_contact_history(uuid,uuid),public.wsm_forecast(uuid,text);
drop index public.contacts_owner_idx,public.opportunities_close_idx;
alter table public.contacts drop column tags,drop column custom;
commit;
