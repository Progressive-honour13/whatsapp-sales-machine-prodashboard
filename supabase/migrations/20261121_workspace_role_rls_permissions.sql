-- WSM Pro role-aware database RLS policies.
-- Keep workspace isolation and enforce least-privilege for direct Supabase API access.
CREATE OR REPLACE FUNCTION public.wsm_has_workspace_permission(p_workspace_id uuid,p_table text,p_action text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path=public,auth
AS $function$
 SELECT COALESCE((
   SELECT CASE wm.role
     WHEN 'owner' THEN true
     WHEN 'admin' THEN true
     WHEN 'manager' THEN true
     WHEN 'sales' THEN
       CASE p_action
         WHEN 'select' THEN p_table IN ('contacts','tasks','opportunities','message_templates','products')
         WHEN 'insert' THEN p_table IN ('contacts','tasks','opportunities','message_templates')
         WHEN 'update' THEN p_table IN ('contacts','tasks','opportunities','message_templates')
         WHEN 'delete' THEN p_table='tasks'
         ELSE false END
     WHEN 'support' THEN
       CASE p_action
         WHEN 'select' THEN p_table IN ('contacts','tasks','conversations','messages','message_templates')
         WHEN 'insert' THEN p_table IN ('contacts','tasks','conversations','messages','message_templates')
         WHEN 'update' THEN p_table IN ('contacts','tasks','conversations','messages','message_templates')
         WHEN 'delete' THEN false ELSE false END
     WHEN 'finance' THEN
       CASE p_action
         WHEN 'select' THEN p_table IN ('contacts','opportunities','products','orders','subscriptions')
         WHEN 'insert' THEN p_table IN ('orders','subscriptions')
         WHEN 'update' THEN p_table IN ('orders','subscriptions')
         WHEN 'delete' THEN false ELSE false END
     WHEN 'educator' THEN
       CASE p_action
         WHEN 'select' THEN p_table IN ('contacts','tasks','message_templates')
         WHEN 'insert' THEN p_table IN ('tasks','message_templates')
         WHEN 'update' THEN p_table IN ('tasks','message_templates')
         WHEN 'delete' THEN false ELSE false END
     WHEN 'department_head' THEN
       CASE p_action
         WHEN 'select' THEN p_table IN ('contacts','tasks','opportunities','products')
         WHEN 'insert' THEN p_table IN ('contacts','tasks','opportunities','products')
         WHEN 'update' THEN p_table IN ('contacts','tasks','opportunities','products')
         WHEN 'delete' THEN p_table='tasks'
         ELSE false END
     WHEN 'auditor' THEN p_action='select'
     WHEN 'data_protection' THEN p_action='select' AND p_table='contacts'
     WHEN 'collaboration_admin' THEN p_action IN ('update','delete') AND wm.role IN ('owner','admin','manager')
     WHEN 'collaboration' THEN
       CASE p_action
         WHEN 'select' THEN wm.role IN ('owner','admin','manager','sales','support','finance','educator','department_head','auditor')
         WHEN 'insert' THEN wm.role IN ('owner','admin','manager','sales','support','finance','educator','department_head')
         WHEN 'update' THEN wm.role IN ('owner','admin','manager','sales','support','finance','educator','department_head')
         WHEN 'delete' THEN wm.role IN ('owner','admin','manager','sales','support','finance','educator','department_head')
         ELSE false END
     ELSE false END
   FROM public.workspace_members wm
   WHERE wm.workspace_id=p_workspace_id AND wm.user_id=auth.uid()
 ),false);
$function$;
REVOKE ALL ON FUNCTION public.wsm_has_workspace_permission(uuid,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.wsm_has_workspace_permission(uuid,text,text) TO authenticated,service_role;

DO $$
DECLARE tbl text;
BEGIN
 FOREACH tbl IN ARRAY ARRAY['contacts','tasks','products','message_templates','opportunities','conversations','messages','orders','subscriptions'] LOOP
   EXECUTE format('DROP POLICY IF EXISTS %I_member_select ON public.%I',tbl,tbl);
   EXECUTE format('DROP POLICY IF EXISTS %I_member_insert ON public.%I',tbl,tbl);
   EXECUTE format('DROP POLICY IF EXISTS %I_member_update ON public.%I',tbl,tbl);
   EXECUTE format('DROP POLICY IF EXISTS %I_member_delete ON public.%I',tbl,tbl);
   EXECUTE format('CREATE POLICY %I_role_select ON public.%I FOR SELECT USING (public.wsm_has_workspace_permission(workspace_id,%L,%L))',tbl,tbl,tbl,'select');
   EXECUTE format('CREATE POLICY %I_role_insert ON public.%I FOR INSERT WITH CHECK (public.wsm_has_workspace_permission(workspace_id,%L,%L))',tbl,tbl,tbl,'insert');
   EXECUTE format('CREATE POLICY %I_role_update ON public.%I FOR UPDATE USING (public.wsm_has_workspace_permission(workspace_id,%L,%L)) WITH CHECK (public.wsm_has_workspace_permission(workspace_id,%L,%L))',tbl,tbl,tbl,'update',tbl,'update');
   EXECUTE format('CREATE POLICY %I_role_delete ON public.%I FOR DELETE USING (public.wsm_has_workspace_permission(workspace_id,%L,%L))',tbl,tbl,tbl,'delete');
 END LOOP;
END $$;

-- Audit data is read-only to authenticated users; writes remain service-side.
DROP POLICY IF EXISTS audit_member_select ON public.audit_events;
CREATE POLICY audit_role_select ON public.audit_events FOR SELECT
USING (workspace_id IS NOT NULL AND public.wsm_has_workspace_permission(workspace_id,'audit_events','select'));

-- Team collaboration records are role-aware. Read-only roles may read, but
-- cannot create, edit or delete. Non-admin users can modify/delete only their
-- own authored records; admins/owners/managers may manage workspace records.
DROP POLICY IF EXISTS "workspace members read collaboration" ON public.wsm_team_collaboration;
DROP POLICY IF EXISTS "workspace members create collaboration" ON public.wsm_team_collaboration;
DROP POLICY IF EXISTS "authors update collaboration" ON public.wsm_team_collaboration;
DROP POLICY IF EXISTS "authors delete collaboration" ON public.wsm_team_collaboration;
CREATE POLICY collaboration_role_select ON public.wsm_team_collaboration FOR SELECT
USING (public.wsm_has_workspace_permission(workspace_id,'collaboration','select'));
CREATE POLICY collaboration_role_insert ON public.wsm_team_collaboration FOR INSERT
WITH CHECK (created_by=auth.uid() AND public.wsm_has_workspace_permission(workspace_id,'collaboration','insert'));
CREATE POLICY collaboration_role_update ON public.wsm_team_collaboration FOR UPDATE
USING (
  public.wsm_has_workspace_permission(workspace_id,'collaboration','update')
  AND (created_by=auth.uid() OR public.wsm_has_workspace_permission(workspace_id,'collaboration_admin','update'))
)
WITH CHECK (
  public.wsm_has_workspace_permission(workspace_id,'collaboration','update')
  AND (created_by=auth.uid() OR public.wsm_has_workspace_permission(workspace_id,'collaboration_admin','update'))
);
CREATE POLICY collaboration_role_delete ON public.wsm_team_collaboration FOR DELETE
USING (
  public.wsm_has_workspace_permission(workspace_id,'collaboration','delete')
  AND (created_by=auth.uid() OR public.wsm_has_workspace_permission(workspace_id,'collaboration_admin','delete'))
);
