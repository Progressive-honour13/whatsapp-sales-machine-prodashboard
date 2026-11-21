-- WSM Pro 0.9.2 workspace policy: two free owned workspaces; paid add-on from the third.
-- Safe to apply to the existing WSM Pro workspace schema. Existing business records are not deleted.

CREATE TABLE IF NOT EXISTS public.workspace_entitlements (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_code text NOT NULL DEFAULT 'additional_workspaces',
  status text NOT NULL DEFAULT 'inactive' CHECK (status IN ('active','inactive','expired','cancelled')),
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.workspace_entitlements ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.workspace_entitlements FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.workspace_entitlements TO service_role;

-- Multi-workspace record trigger: require an explicit selected workspace and verify membership.
CREATE OR REPLACE FUNCTION public.set_workspace_id_from_membership()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF NEW.workspace_id IS NULL THEN
    RAISE EXCEPTION 'Please select a workspace before creating this record.';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.workspace_members wm
    WHERE wm.workspace_id = NEW.workspace_id
      AND wm.user_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'You do not have access to the selected workspace.';
  END IF;
  RETURN NEW;
END;
$function$;

-- Two free owned workspaces. Joining another user's workspace does not consume an owned slot.
CREATE OR REPLACE FUNCTION public.create_workspace_for_current_user(
  workspace_name text,
  workspace_business_type text DEFAULT 'general',
  workspace_currency text DEFAULT 'NGN'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $function$
DECLARE
  caller uuid := auth.uid();
  new_workspace_id uuid;
  cleaned_name text := btrim(workspace_name);
  cleaned_currency text := upper(btrim(workspace_currency));
  owned_count integer;
  has_paid_access boolean := false;
BEGIN
  IF caller IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(caller::text, 0));

  IF cleaned_name IS NULL OR char_length(cleaned_name) < 2 OR char_length(cleaned_name) > 100 THEN
    RAISE EXCEPTION 'Workspace name must be between 2 and 100 characters';
  END IF;
  IF workspace_business_type IS NULL OR workspace_business_type NOT IN ('general','retail','services','education','freelance') THEN
    RAISE EXCEPTION 'Unsupported business type';
  END IF;
  IF cleaned_currency IS NULL OR cleaned_currency NOT IN ('NGN','USD','GBP','EUR','CAD','AUD') THEN
    RAISE EXCEPTION 'Unsupported currency';
  END IF;

  SELECT count(*) INTO owned_count
  FROM public.workspace_members
  WHERE user_id = caller AND role = 'owner';

  SELECT EXISTS (
    SELECT 1 FROM public.workspace_entitlements
    WHERE user_id = caller
      AND status = 'active'
      AND (expires_at IS NULL OR expires_at > now())
  ) INTO has_paid_access;

  IF owned_count >= 2 AND NOT has_paid_access THEN
    RAISE EXCEPTION 'FREE_WORKSPACE_LIMIT: Your two free owned workspaces are in use. Purchase the additional-workspace plan to create more.';
  END IF;

  INSERT INTO public.workspaces (name,business_type,currency)
  VALUES (cleaned_name,workspace_business_type,cleaned_currency)
  RETURNING id INTO new_workspace_id;

  INSERT INTO public.workspace_members (workspace_id,user_id,role)
  VALUES (new_workspace_id,caller,'owner');

  RETURN new_workspace_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.create_workspace_for_current_user(text,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_workspace_for_current_user(text,text,text) TO authenticated;
