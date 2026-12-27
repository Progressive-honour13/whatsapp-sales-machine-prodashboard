begin;
do $$ declare p record; begin for p in select tablename,policyname from pg_policies where schemaname='public' and cmd='SELECT' and qual like '%wsm_my_workspaces%' loop
 execute format('alter policy %I on public.%I using (is_workspace_member(workspace_id))',p.policyname,p.tablename); end loop; end $$;
drop function public.wsm_my_workspaces();
drop index public.wsm_opp_created_idx,public.wsm_opp_contact_idx,public.wsm_opp_product_idx,public.wsm_task_created_idx,public.wsm_task_contact_idx,public.wsm_order_contact_idx,public.wsm_order_product_idx,public.wsm_conversation_contact_idx,public.wsm_note_contact_idx,public.wsm_ticket_contact_idx,public.wsm_item_product_idx,public.wsm_move_product_idx,public.wsm_move_order_idx,public.wsm_doc_contact_idx,public.wsm_doc_order_idx,public.wsm_member_user_idx,public.wsm_run_rule_idx,public.wsm_run_task_idx,public.wsm_contact_name_idx;
commit;
