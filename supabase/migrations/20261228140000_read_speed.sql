-- Speed for large workspaces. Who can read what does not change: the same membership question is asked once per query instead of once per row.
begin;
create function public.wsm_my_workspaces() returns setof uuid language sql stable security definer set search_path=pg_catalog,public as $$ select workspace_id from public.workspace_members where user_id=auth.uid() $$;
revoke all on function public.wsm_my_workspaces() from public,anon; grant execute on function public.wsm_my_workspaces() to authenticated,service_role;
do $$ declare p record; begin for p in select tablename,policyname from pg_policies where schemaname='public' and cmd='SELECT' and qual='is_workspace_member(workspace_id)' loop
 execute format('alter policy %I on public.%I using (workspace_id in (select public.wsm_my_workspaces()))',p.policyname,p.tablename); end loop; end $$;
-- Following a link from a person, product or order, and deleting one, no longer reads whole tables.
create index wsm_opp_created_idx on public.opportunities(workspace_id,created_at desc); create index wsm_opp_contact_idx on public.opportunities(contact_id); create index wsm_opp_product_idx on public.opportunities(product_id);
create index wsm_task_created_idx on public.tasks(workspace_id,created_at desc); create index wsm_task_contact_idx on public.tasks(contact_id);
create index wsm_order_contact_idx on public.orders(contact_id); create index wsm_order_product_idx on public.orders(product_id);
create index wsm_conversation_contact_idx on public.conversations(contact_id); create index wsm_note_contact_idx on public.record_notes(contact_id); create index wsm_ticket_contact_idx on public.support_tickets(contact_id);
create index wsm_item_product_idx on public.order_items(product_id); create index wsm_move_product_idx on public.stock_movements(product_id); create index wsm_move_order_idx on public.stock_movements(order_id);
create index wsm_doc_contact_idx on public.wsm_documents(contact_id); create index wsm_doc_order_idx on public.wsm_documents(order_id);
create index wsm_member_user_idx on public.workspace_members(user_id); create index wsm_run_rule_idx on public.automation_runs(rule_id); create index wsm_run_task_idx on public.automation_runs(task_id);
create index wsm_contact_name_idx on public.contacts(workspace_id,lower(name),id);
commit;
