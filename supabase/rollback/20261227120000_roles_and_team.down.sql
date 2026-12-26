-- Undoes step 3 and restores the earlier access rules exactly.
begin;
do $$ declare t text; begin foreach t in array array['contacts','tasks','products','message_templates','opportunities','conversations','messages','orders','subscriptions'] loop
 execute format('drop trigger wsm_guard_links on public.%I',t);
 execute format('drop policy %I on public.%I',t||'_role_insert',t); execute format('drop policy %I on public.%I',t||'_role_update',t); execute format('drop policy %I on public.%I',t||'_role_delete',t);
 execute format('create policy %I on public.%I for insert with check(public.is_workspace_member(workspace_id))',t||'_member_insert',t);
 execute format('create policy %I on public.%I for update using(public.is_workspace_member(workspace_id)) with check(public.is_workspace_member(workspace_id))',t||'_member_update',t);
 execute format('create policy %I on public.%I for delete using(public.is_workspace_member(workspace_id))',t||'_member_delete',t); end loop; end $$;
drop policy collaboration_role_insert on public.wsm_team_collaboration; drop policy collaboration_author_update on public.wsm_team_collaboration; drop policy collaboration_delete on public.wsm_team_collaboration;
create policy "workspace members create collaboration" on public.wsm_team_collaboration for insert to authenticated with check(created_by=auth.uid() and public.wsm_is_current_user_workspace_member(workspace_id));
create policy "authors update collaboration" on public.wsm_team_collaboration for update to authenticated using(created_by=auth.uid() and public.wsm_is_current_user_workspace_member(workspace_id)) with check(created_by=auth.uid() and public.wsm_is_current_user_workspace_member(workspace_id));
create policy "authors delete collaboration" on public.wsm_team_collaboration for delete to authenticated using(created_by=auth.uid() and public.wsm_is_current_user_workspace_member(workspace_id));
drop policy member_read_workspace_members on public.workspace_members; create policy member_read_own_memberships on public.workspace_members for select using(user_id=auth.uid());
drop policy audit_oversight_select on public.audit_events; create policy audit_member_select on public.audit_events for select using(workspace_id is not null and public.is_workspace_member(workspace_id));
drop function public.wsm_guard_links(); drop function public.wsm_team_list(uuid,uuid); drop function public.wsm_set_member(uuid,uuid,uuid,text); drop function public.wsm_create_invite(uuid,uuid,text,text); drop function public.wsm_redeem_invite(text,uuid); drop function public.wsm_revoke_invite(uuid,uuid,uuid); drop function public.wsm_can(uuid,text,text); drop function public.wsm_has_role(uuid,text[]);
drop table public.wsm_role_permissions;
grant all on public.workspaces,public.workspace_members,public.contacts,public.tasks,public.products,public.message_templates,public.opportunities,public.conversations,public.messages,public.orders,public.subscriptions,public.audit_events to anon,authenticated;
grant all on public.wsm_team_collaboration to authenticated;
commit;
