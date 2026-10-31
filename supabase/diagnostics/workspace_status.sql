-- Read-only diagnostics: run in Supabase SQL Editor. Does not modify data.
SELECT n.nspname AS schema_name, p.proname AS function_name, pg_get_function_arguments(p.oid) AS arguments
FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
WHERE n.nspname='public' AND p.proname='create_workspace_for_current_user';

SELECT wm.user_id, wm.workspace_id, wm.role, w.name AS workspace_name, w.business_type, w.currency
FROM public.workspace_members wm JOIN public.workspaces w ON w.id=wm.workspace_id
ORDER BY wm.created_at;
