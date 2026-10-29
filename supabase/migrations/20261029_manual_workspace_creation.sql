-- WSM Pro 0.8.2: explicit, user-initiated workspace creation.
-- Additive migration: does not create a workspace or membership during deployment.
-- Existing workspaces and records are untouched.
create or replace function public.create_workspace_for_current_user(
  workspace_name text,
  workspace_business_type text default 'general',
  workspace_currency text default 'NGN', 'USD', 'GBP', 'EUR', 'INR'
) returns uuid
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  caller uuid := auth.uid();
  new_workspace_id uuid;
  cleaned_name text := btrim(workspace_name);
begin
  if caller is null then
    raise exception 'Authentication required';
  end if;
  if cleaned_name is null or char_length(cleaned_name) < 2 or char_length(cleaned_name) > 100 then
    raise exception 'Workspace name must be between 2 and 100 characters';
  end if;
  if workspace_business_type not in ('general','retail','services','education','freelance') then
    raise exception 'Unsupported business type';
  end if;
  if upper(workspace_currency) not in ('NGN','USD','GBP','EUR','CAD','AUD') then
    raise exception 'Supported currency';
  end if;
  -- Do not silently attach users to another workspace or create duplicate memberships.
  if exists(select 1 from public.workspace_members where user_id = caller) then
    raise exception 'This account already belongs to a workspace';
  end if;
  insert into public.workspaces(name,business_type,currency)
  values(cleaned_name,workspace_business_type,upper(workspace_currency))
  returning id into new_workspace_id;
  insert into public.workspace_members(workspace_id,user_id,role)
  values(new_workspace_id,caller,'owner');
  return new_workspace_id;
end;
$$;
revoke all on function public.create_workspace_for_current_user(text,text,text) from public, anon;
grant execute on function public.create_workspace_for_current_user(text,text,text) to authenticated;
