-- WSM Pro 0.8.2: explicit, user-initiated workspace creation.
-- Apply to the EXISTING project after reviewing it. This does not create a workspace now.
-- It does not modify or transfer any existing workspace or membership.

CREATE OR REPLACE FUNCTION public.create_workspace_for_current_user(
    workspace_name text,
    workspace_business_type text DEFAULT 'general',
    workspace_currency text DEFAULT 'NGN'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    caller uuid := auth.uid();
    new_workspace_id uuid;
    cleaned_name text := btrim(workspace_name);
    cleaned_business_type text := btrim(workspace_business_type);
    cleaned_currency text := upper(btrim(workspace_currency));
BEGIN
    IF caller IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    -- Serialize creation attempts for this authenticated user to avoid concurrent duplicates.
    PERFORM 1 FROM auth.users WHERE id = caller FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Authenticated user was not found';
    END IF;

    IF cleaned_name IS NULL
       OR char_length(cleaned_name) < 2
       OR char_length(cleaned_name) > 100 THEN
        RAISE EXCEPTION 'Workspace name must be between 2 and 100 characters';
    END IF;

    IF cleaned_business_type IS NULL
       OR cleaned_business_type NOT IN ('general', 'retail', 'services', 'education', 'freelance') THEN
        RAISE EXCEPTION 'Unsupported business type';
    END IF;

    IF cleaned_currency IS NULL
       OR cleaned_currency NOT IN ('NGN', 'USD', 'GBP', 'EUR', 'CAD', 'AUD') THEN
        RAISE EXCEPTION 'Unsupported currency. Use NGN, USD, GBP, EUR, CAD or AUD';
    END IF;

    -- This release supports one workspace per user. Never silently attach to an existing workspace.
    IF EXISTS (
        SELECT 1 FROM public.workspace_members WHERE user_id = caller
    ) THEN
        RAISE EXCEPTION 'This account already belongs to a workspace';
    END IF;

    INSERT INTO public.workspaces (name, business_type, currency)
    VALUES (cleaned_name, cleaned_business_type, cleaned_currency)
    RETURNING id INTO new_workspace_id;

    INSERT INTO public.workspace_members (workspace_id, user_id, role)
    VALUES (new_workspace_id, caller, 'owner');

    RETURN new_workspace_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_workspace_for_current_user(text, text, text)
    FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_workspace_for_current_user(text, text, text)
    TO authenticated;
