begin;
do $$ begin if exists(select 1 from public.wsm_payments where method<>'earlier') or exists(select 1 from public.wsm_documents where due_on is not null or valid_until is not null or status in ('accepted','declined')) then raise exception 'Payments, due dates or decided quotations are recorded. Fix forward instead.'; end if; end $$;
drop trigger wsm_guard_order on public.orders;drop function public.wsm_guard_order();
drop function public.wsm_issue_document(uuid,uuid,uuid,text,text,date);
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
 return jsonb_build_object('total',total,'data',rows); end $function$
;

CREATE OR REPLACE FUNCTION public.wsm_find_duplicates(p_workspace uuid, p_phone text, p_email text, p_except uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'public'
AS $function$
 select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name,'phone_e164',phone_e164,'email',email,'stage',stage) order by created_at),'[]') from (select c.* from public.contacts c where c.workspace_id=p_workspace and c.id is distinct from p_except
 and ((public.wsm_phone_key(p_phone,(select country from public.workspaces where id=p_workspace))=c.phone_key) or (nullif(btrim(p_email),'') is not null and lower(c.email)=lower(btrim(p_email)))) order by created_at limit 10) c $function$
;

CREATE OR REPLACE FUNCTION public.wsm_update_customer_order(p_workspace uuid, p_actor uuid, p_order uuid, p_status text, p_fulfilment text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare o public.orders; it record; mv jsonb; begin
 if not public.wsm_member_can(p_workspace,p_actor,'orders','write') then return jsonb_build_object('ok',false,'code','ROLE_NOT_ALLOWED'); end if;
 select * into o from public.orders where id=p_order and workspace_id=p_workspace for update; if not found then return jsonb_build_object('ok',false,'code','ORDER_NOT_FOUND'); end if;
 if p_status is not null and p_status not in ('pending','paid','failed','refunded','cancelled') or p_fulfilment is not null and p_fulfilment not in ('new','processing','shipped','completed','cancelled') then return jsonb_build_object('ok',false,'code','INVALID_STATUS'); end if;
 if o.fulfilment='cancelled' and coalesce(p_fulfilment,'cancelled')<>'cancelled' then return jsonb_build_object('ok',false,'code','ORDER_CANCELLED'); end if;
 if p_fulfilment='cancelled' and o.fulfilment<>'cancelled' then for it in select product_id,quantity from public.order_items where order_id=o.id and product_id is not null loop perform public.wsm_move_stock(p_workspace,p_actor,it.product_id,it.quantity,'Order '||coalesce(o.order_number,0)||' cancelled',o.id); end loop; end if;
 update public.orders set status=coalesce(p_status,status),fulfilment=coalesce(p_fulfilment,fulfilment),paid_at=case when p_status='paid' then coalesce(paid_at,now()) when p_status is not null and p_status<>'refunded' then null else paid_at end,updated_at=now() where id=o.id;
 insert into public.audit_events(workspace_id,actor_user_id,action,entity_type,entity_id,metadata) values(p_workspace,p_actor,'order.updated','orders',o.id::text,jsonb_strip_nulls(jsonb_build_object('payment',p_status,'fulfilment',p_fulfilment)));
 return jsonb_build_object('ok',true); end $function$
;

CREATE OR REPLACE FUNCTION public.wsm_issue_document(p_workspace uuid, p_actor uuid, p_order uuid, p_kind text, p_note text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare o public.orders; w public.workspaces; c public.contacts; d uuid; n text; begin
 if not public.wsm_member_can(p_workspace,p_actor,'wsm_documents','write') then return jsonb_build_object('ok',false,'code','ROLE_NOT_ALLOWED'); end if;
 if p_kind not in ('quotation','invoice','receipt') then return jsonb_build_object('ok',false,'code','INVALID_STATUS'); end if;
 select * into o from public.orders where id=p_order and workspace_id=p_workspace; if not found then return jsonb_build_object('ok',false,'code','ORDER_NOT_FOUND'); end if;
 if p_kind='receipt' and o.status<>'paid' then return jsonb_build_object('ok',false,'code','ORDER_NOT_PAID'); end if;
 select * into w from public.workspaces where id=p_workspace; select * into c from public.contacts where id=o.contact_id;
 n:=case p_kind when 'quotation' then 'QUO-' when 'invoice' then 'INV-' else 'RCT-' end||lpad(public.wsm_next_number(p_workspace,p_kind)::text,5,'0');
 insert into public.wsm_documents(workspace_id,kind,number,contact_id,order_id,amount,currency,created_by,content) values(p_workspace,p_kind,n,o.contact_id,o.id,o.amount,o.currency,p_actor,jsonb_build_object('seller',jsonb_build_object('name',w.name,'phone',w.phone,'address',w.address),
  'buyer',jsonb_build_object('name',c.name,'organisation',c.organisation,'phone',c.phone_e164,'email',c.email),'order_number',o.order_number,'items',(select coalesce(jsonb_agg(jsonb_build_object('name',name,'quantity',quantity,'unit_price',unit_price,'total',round(quantity*unit_price,2)) order by created_at,id),'[]') from public.order_items where order_id=o.id),
  'discount',o.discount,'tax',o.tax,'total',o.amount,'note',left(p_note,1000),'paid_at',o.paid_at)) returning id into d;
 insert into public.audit_events(workspace_id,actor_user_id,action,entity_type,entity_id,metadata) values(p_workspace,p_actor,'document.issued','wsm_documents',d::text,jsonb_build_object('number',n));
 return jsonb_build_object('ok',true,'id',d,'number',n); end $function$
;

CREATE OR REPLACE FUNCTION public.wsm_summary(p_workspace uuid, p_actor uuid, p_timezone text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare tz text; d0 timestamptz; begin
 if not exists(select 1 from public.workspace_members where workspace_id=p_workspace and user_id=p_actor) then return null; end if;
 tz:=(select timezone from public.workspaces where id=p_workspace); begin if p_timezone ~ '^[A-Za-z]' and now() at time zone p_timezone is not null then tz:=p_timezone; end if; exception when invalid_parameter_value then null; end; d0:=date_trunc('day',now() at time zone tz) at time zone tz;
 return jsonb_build_object('timezone',tz,
 'contacts',(select jsonb_build_object('total',count(*),'opted_in',count(*) filter(where consent_status='opted_in'),'opted_out',count(*) filter(where consent_status='opted_out'),'review',count(*) filter(where phone_key is null or consent_status='unknown'),'new_30d',count(*) filter(where created_at>now()-interval '30 days')) from public.contacts where workspace_id=p_workspace),
 'tasks',(select jsonb_build_object('total',count(*),'open',count(*) filter(where status in ('open','in_progress')),'overdue',count(*) filter(where status in ('open','in_progress') and due_at<now()),'today',count(*) filter(where status in ('open','in_progress') and due_at>=d0 and due_at<d0+interval '1 day'),'done',count(*) filter(where status='done')) from public.tasks where workspace_id=p_workspace),
 'products',(select count(*) from public.products where workspace_id=p_workspace),'low_stock',(select count(*) from public.products where workspace_id=p_workspace and track_stock and stock_quantity<=reorder_level),
 'tickets',(select jsonb_build_object('open',count(*) filter(where status='open'),'waiting',count(*) filter(where status='waiting'),'resolved',count(*) filter(where status='resolved')) from public.support_tickets where workspace_id=p_workspace),
 'stages',(select coalesce(jsonb_agg(jsonb_build_object('stage',stage,'currency',currency,'count',n,'value',v,'weighted',wv)),'[]') from (select stage,currency,count(*) n,sum(estimated_value) v,round(sum(estimated_value*probability/100.0),2) wv from public.opportunities where workspace_id=p_workspace group by 1,2) x),
 'orders',(select coalesce(jsonb_agg(jsonb_build_object('currency',currency,'count',n,'paid',paid,'unpaid',unpaid,'refunded',ref)),'[]') from (select currency,count(*) n,coalesce(sum(amount) filter(where status='paid'),0) paid,coalesce(sum(amount) filter(where status='pending' and fulfilment<>'cancelled'),0) unpaid,coalesce(sum(amount) filter(where status='refunded'),0) ref from public.orders where workspace_id=p_workspace group by 1) x),
 'months',(with g as (select g,to_char(g,'YYYY-MM') m from generate_series(date_trunc('month',now() at time zone tz)-interval '5 months',date_trunc('month',now() at time zone tz),interval '1 month') g),
   c as (select date_trunc('month',created_at at time zone tz) g,count(*) n from public.contacts where workspace_id=p_workspace and created_at>=(date_trunc('month',now() at time zone tz)-interval '5 months') at time zone tz group by 1),
   o as (select date_trunc('month',closed_at at time zone tz) g,count(*) filter(where stage='won') w,count(*) filter(where stage='lost') l from public.opportunities where workspace_id=p_workspace and stage in ('won','lost') and closed_at>=(date_trunc('month',now() at time zone tz)-interval '5 months') at time zone tz group by 1)
   select jsonb_agg(jsonb_build_object('month',g.m,'contacts',coalesce(c.n,0),'won',coalesce(o.w,0),'lost',coalesce(o.l,0)) order by g.m) from g left join c on c.g=g.g left join o on o.g=g.g),
 'sources',(select coalesce(jsonb_agg(jsonb_build_object('source',s,'contacts',n,'won',w)),'[]') from (select coalesce(nullif(source,''),'not recorded') s,count(*) n,count(*) filter(where stage='won') w from public.contacts where workspace_id=p_workspace group by 1 order by 2 desc limit 8) x),
 'stalled',(select coalesce(jsonb_agg(x),'[]') from (select o.id,o.title,o.stage,o.estimated_value value,o.currency,o.updated_at,c.name contact_name from public.opportunities o left join public.contacts c on c.id=o.contact_id where o.workspace_id=p_workspace and o.stage not in ('won','lost') and o.updated_at<now()-interval '14 days' order by o.estimated_value desc limit 10) x),
 'quiet',(select coalesce(jsonb_agg(x),'[]') from (select id,name,last_contact_at from public.contacts where workspace_id=p_workspace and stage not in ('won','lost') and coalesce(last_contact_at,created_at)<now()-interval '30 days' order by coalesce(last_contact_at,created_at) limit 10) x),
 'recent',(select coalesce(jsonb_agg(x order by at desc),'[]') from (select * from ((select 'contact' kind,name label,created_at at from public.contacts where workspace_id=p_workspace order by created_at desc limit 5) union all (select 'opportunity',title,created_at from public.opportunities where workspace_id=p_workspace order by created_at desc limit 5) union all (select 'task',title,created_at from public.tasks where workspace_id=p_workspace order by created_at desc limit 5) union all (select 'order','Order '||coalesce(order_number::text,''),created_at from public.orders where workspace_id=p_workspace order by created_at desc limit 5)) u order by at desc limit 6) x)); end $function$
;

CREATE OR REPLACE FUNCTION public.wsm_dashboard(p_workspace uuid, p_actor uuid, p_timezone text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$ declare tz text; m0 timestamp; w0 timestamp; begin
 if not exists(select 1 from public.workspace_members where workspace_id=p_workspace and user_id=p_actor) then return null; end if;
 tz:=(select timezone from public.workspaces where id=p_workspace); begin if p_timezone ~ '^[A-Za-z]' and now() at time zone p_timezone is not null then tz:=p_timezone; end if; exception when invalid_parameter_value then null; end;
 m0:=date_trunc('month',now() at time zone tz)-interval '5 months'; w0:=date_trunc('week',now() at time zone tz)-interval '11 weeks';
 return jsonb_build_object('timezone',tz,
 -- Each week is one short range on an index, so a large workspace stays quick.
 'weeks',(select jsonb_agg(jsonb_build_object('week',to_char(g,'YYYY-MM-DD'),'leads',(select count(*) from public.contacts where workspace_id=p_workspace and created_at>=a and created_at<b),'tasks_added',(select count(*) from public.tasks where workspace_id=p_workspace and created_at>=a and created_at<b),'tasks_done',(select count(*) from public.tasks where workspace_id=p_workspace and completed_at>=a and completed_at<b),
  'activity',(select count(*) from public.record_notes where workspace_id=p_workspace and created_at>=a and created_at<b)+(select count(*) from public.support_tickets where workspace_id=p_workspace and created_at>=a and created_at<b)+(select count(*) from public.messages where workspace_id=p_workspace and created_at>=a and created_at<b)+(select count(*) from public.orders where workspace_id=p_workspace and created_at>=a and created_at<b)) order by g)
  from (select g,g at time zone tz a,(g+interval '1 week') at time zone tz b from generate_series(w0,w0+interval '11 weeks',interval '1 week') g) w),
 'months',(select jsonb_agg(to_char(g,'YYYY-MM') order by g) from generate_series(m0,m0+interval '5 months',interval '1 month') g),
 'revenue',(select coalesce(jsonb_agg(x order by currency,"month"),'[]') from (select currency,to_char(paid_at at time zone tz,'YYYY-MM') "month",sum(amount) value,count(*) n from public.orders where workspace_id=p_workspace and status='paid' and paid_at>=m0 at time zone tz group by 1,2) x),
 'won',(select coalesce(jsonb_agg(x order by currency,"month"),'[]') from (select currency,to_char(closed_at at time zone tz,'YYYY-MM') "month",sum(estimated_value) value,count(*) n from public.opportunities where workspace_id=p_workspace and stage='won' and closed_at>=m0 at time zone tz group by 1,2) x),
 'closed_30d',(select jsonb_build_object('won',count(*) filter(where stage='won'),'lost',count(*) filter(where stage='lost')) from public.opportunities where workspace_id=p_workspace and stage in ('won','lost') and closed_at>now()-interval '30 days'),
 'won_30d',(select coalesce(jsonb_agg(x),'[]') from (select currency,sum(estimated_value) value from public.opportunities where workspace_id=p_workspace and stage='won' and closed_at>now()-interval '30 days' group by 1) x),
 'conversion',(select jsonb_build_object('won',count(*) filter(where stage='won' and closed_at>now()-interval '90 days'),'lost',count(*) filter(where stage='lost' and closed_at>now()-interval '90 days'),'won_before',count(*) filter(where stage='won' and closed_at<=now()-interval '90 days'),'lost_before',count(*) filter(where stage='lost' and closed_at<=now()-interval '90 days')) from public.opportunities where workspace_id=p_workspace and stage in ('won','lost') and closed_at>now()-interval '180 days'),
 'leads',(select jsonb_build_object('new_7d',count(*) filter(where created_at>now()-interval '7 days'),'new_30d',count(*) filter(where created_at>now()-interval '30 days'),'before_30d',count(*) filter(where created_at<=now()-interval '30 days')) from public.contacts where workspace_id=p_workspace and created_at>now()-interval '60 days'),
 'followups',(select jsonb_build_object('open',count(*),'overdue',count(*) filter(where due_at<now()),'mine',count(*) filter(where assigned_to=p_actor)) from public.tasks where workspace_id=p_workspace and contact_id is not null and status in ('open','in_progress')),
 'unread',(select coalesce(sum(unread_count),0) from public.conversations where workspace_id=p_workspace),
 'customers',(select coalesce(jsonb_agg(x order by at desc),'[]') from (select * from ((select 'note' kind,c.id contact_id,c.name label,n.created_at at from public.record_notes n join public.contacts c on c.id=n.contact_id where n.workspace_id=p_workspace order by n.created_at desc limit 6) union all (select 'message_'||m.direction,c.id,c.name,m.created_at from public.messages m join public.conversations v on v.id=m.conversation_id join public.contacts c on c.id=v.contact_id where m.workspace_id=p_workspace order by m.created_at desc limit 6) union all (select 'ticket',t.contact_id,coalesce(c.name,t.subject),t.created_at from public.support_tickets t left join public.contacts c on c.id=t.contact_id where t.workspace_id=p_workspace order by t.created_at desc limit 6) union all (select 'contact',id,name,created_at from public.contacts where workspace_id=p_workspace order by created_at desc limit 6)) u order by at desc limit 6) x),
 'sales',(select coalesce(jsonb_agg(x order by at desc),'[]') from (select * from ((select stage kind,id,title label,estimated_value value,currency,closed_at at from public.opportunities where workspace_id=p_workspace and stage in ('won','lost') and closed_at is not null order by closed_at desc limit 6) union all (select 'opportunity',id,title,estimated_value,currency,created_at from public.opportunities where workspace_id=p_workspace and stage not in ('won','lost') order by created_at desc limit 6) union all (select 'paid',id,'Order '||coalesce(order_number::text,''),amount,currency,paid_at from public.orders where workspace_id=p_workspace and status='paid' and paid_at is not null order by paid_at desc limit 6)) u order by at desc limit 6) x)); end $function$
;

revoke all on function public.wsm_issue_document(uuid,uuid,uuid,text,text) from public,anon,authenticated;grant execute on function public.wsm_issue_document(uuid,uuid,uuid,text,text) to service_role;
drop function public.wsm_report(uuid,uuid,date,date,text),public.wsm_decide_quotation(uuid,uuid,uuid,boolean),public.wsm_create_quotation(uuid,uuid,jsonb),public.wsm_receivables(uuid,uuid,text),public.wsm_owed(uuid,text),public.wsm_decide_payment(uuid,uuid,uuid,text,text),public.wsm_record_payment(uuid,uuid,uuid,jsonb),public.wsm_settle_order(uuid),public.wsm_order_money(uuid);
drop index public.wsm_documents_order_idx;
alter table public.wsm_documents drop constraint wsm_documents_status_check,add constraint wsm_documents_status_check check(status in ('issued','void'));
alter table public.wsm_documents drop column due_on,drop column valid_until;
delete from public.wsm_role_permissions where resource='wsm_payments';
drop table public.wsm_payments;
commit;
