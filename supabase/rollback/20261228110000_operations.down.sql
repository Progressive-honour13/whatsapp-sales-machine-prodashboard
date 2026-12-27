-- Undoes operations. REFUSES if orders, documents, tickets or automations have been used, because that work would be lost.
begin;
do $$ begin if exists(select 1 from public.order_items) or exists(select 1 from public.wsm_documents) or exists(select 1 from public.support_tickets) or exists(select 1 from public.automation_rules) or exists(select 1 from public.stock_movements) then raise exception 'These features are in use. Fix forward instead.'; end if; end $$;
do $$ declare t record; begin for t in select tgname,tgrelid::regclass r from pg_trigger where not tgisinternal and tgname in ('wsm_notify_assigned','wsm_automate','wsm_automate_new','wsm_automate_stage','wsm_automate_paid','wsm_guard_stock') loop execute format('drop trigger %I on %s',t.tgname,t.r); end loop; end $$;
drop table public.automation_runs,public.automation_rules,public.wsm_notifications,public.ticket_replies,public.support_tickets,public.wsm_documents,public.stock_movements,public.order_items,public.wsm_counters;
do $$ declare f record; begin for f in select p.oid::regprocedure s from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('wsm_next_number','wsm_member_can','wsm_move_stock','wsm_adjust_stock','wsm_create_customer_order','wsm_update_customer_order','wsm_issue_document','wsm_ticket_defaults','wsm_notify_assigned','wsm_automate','wsm_summary','wsm_store','wsm_guard_stock') loop execute format('drop function %s',f.s); end loop; end $$;
create or replace function public.wsm_guard_links() returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
declare n jsonb:=to_jsonb(new); o jsonb:=case when tg_op='UPDATE' then to_jsonb(old) else '{}'::jsonb end; c record; ok boolean;
begin
 if tg_op='UPDATE' and new.workspace_id is distinct from old.workspace_id then raise exception 'A record cannot be moved to another workspace.' using errcode='42501'; end if;
 for c in select * from (values('contact_id','contacts'),('product_id','products'),('conversation_id','conversations')) v(col,tbl) loop
  if n->>c.col is not null and n->>c.col is distinct from o->>c.col then execute format('select exists(select 1 from public.%I where id=$1 and workspace_id=$2)',c.tbl) into ok using (n->>c.col)::uuid,new.workspace_id;
   if not ok then raise exception 'The linked record is not in this workspace.' using errcode='23514'; end if; end if; end loop;
 for c in select unnest(array['owner_user_id','assigned_to']) col loop
  if n->>c.col is not null and n->>c.col is distinct from o->>c.col and not exists(select 1 from public.workspace_members where workspace_id=new.workspace_id and user_id=(n->>c.col)::uuid) then raise exception 'That person is not in this workspace.' using errcode='23514'; end if; end loop;
 return new; end $$;
delete from public.wsm_role_permissions where resource in ('order_items','stock_movements','support_tickets','ticket_replies','wsm_documents','automation_rules');
drop index public.orders_ws_created_idx;
alter table public.orders drop column order_number,drop column fulfilment,drop column notes,drop column discount,drop column tax,drop column created_by,drop column updated_at;
alter table public.products drop column track_stock,drop column stock_quantity,drop column reorder_level,drop column show_in_store;
commit;
