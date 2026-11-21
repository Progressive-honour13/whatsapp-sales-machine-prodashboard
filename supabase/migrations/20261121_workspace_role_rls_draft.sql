-- DRAFT SECURITY MIGRATION: role-level RLS for core workspace records.
-- Review and apply only after staging tests and explicit production approval.
create or replace function public.wsm_role_can(p_workspace_id uuid,p_action text,p_table text)
returns boolean
language sql
stable
security definer
set search_path=public
as $$
 select coalesce((
  select case lower(wm.role)
   when 'owner' then true
   when 'admin' then true
   when 'manager' then true
   when 'sales' then p_table in ('contacts','tasks','opportunities','message_templates','products') and p_action in ('select','insert','update')
      or p_table='tasks' and p_action='delete'
   when 'support' then p_table in ('contacts','tasks','conversations','messages','message_templates') and p_action in ('select','insert','update')
   when 'finance' then p_table in ('contacts','opportunities','products','orders') and p_action='select'
      or p_table='orders' and p_action in ('insert','update')
   when 'educator' then p_table in ('contacts','tasks','message_templates') and p_action='select'
      or p_table='tasks' and p_action in ('insert','update')
   when 'department_head' then p_table in ('contacts','tasks','opportunities','products') and p_action in ('select','insert','update')
      or p_table='tasks' and p_action='delete'
   when 'auditor' then p_action='select'
   when 'data_protection' then p_table in ('contacts','workspace_members','audit_events') and p_action='select'
   else false end
  from public.workspace_members wm
  where wm.workspace_id=p_workspace_id and wm.user_id=auth.uid()
 ),false);
$$;
revoke execute on function public.wsm_role_can(uuid,text,text) from public, anon;
grant execute on function public.wsm_role_can(uuid,text,text) to authenticated, service_role;

-- Replace the existing member-only CRUD policies on core data tables.
do $$
declare t text;
begin
 foreach t in array array['contacts','tasks','products','message_templates','opportunities'] loop
  execute format('drop policy if exists %I on public.%I',t||'_member_select',t);
  execute format('drop policy if exists %I on public.%I',t||'_member_insert',t);
  execute format('drop policy if exists %I on public.%I',t||'_member_update',t);
  execute format('drop policy if exists %I on public.%I',t||'_member_delete',t);
  execute format('create policy %I on public.%I for select to authenticated using (public.wsm_role_can(workspace_id,''select'',%L))',t||'_role_select',t,t);
  execute format('create policy %I on public.%I for insert to authenticated with check (public.wsm_role_can(workspace_id,''insert'',%L))',t||'_role_insert',t,t);
  execute format('create policy %I on public.%I for update to authenticated using (public.wsm_role_can(workspace_id,''update'',%L)) with check (public.wsm_role_can(workspace_id,''update'',%L))',t||'_role_update',t,t,t);
  execute format('create policy %I on public.%I for delete to authenticated using (public.wsm_role_can(workspace_id,''delete'',%L))',t||'_role_delete',t,t);
 end loop;
end $$;
