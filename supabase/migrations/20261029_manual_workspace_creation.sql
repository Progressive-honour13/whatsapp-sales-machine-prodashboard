-- WSM Pro 0.8.7: users may own up to three separate workspaces.
-- Run in Supabase SQL Editor once. Does not create a workspace by itself.
create or replace function public.create_workspace_for_current_user(
  workspace_name text,
  workspace_business_type text default 'general',
  workspace_currency text default 'NGN'
) returns uuid
language plpgsql security definer set search_path = public, auth
as $$
declare caller uuid := auth.uid(); new_workspace_id uuid; cleaned_name text := btrim(workspace_name); member_count integer;
begin
  if caller is null then raise exception 'Authentication required'; end if;
  if cleaned_name is null or char_length(cleaned_name)<2 or char_length(cleaned_name)>100 then raise exception 'Workspace name must be between 2 and 100 characters'; end if;
  if workspace_business_type not in ('general','retail','services','education','freelance') then raise exception 'Unsupported business type'; end if;
  if upper(btrim(workspace_currency)) not in ('NGN','USD','GBP','EUR','CAD','AUD') then raise exception 'Unsupported currency'; end if;
  select count(*) into member_count from public.workspace_members where user_id=caller;
  if member_count >= 3 then raise exception 'Workspace limit reached: each account can create or join up to 3 workspaces'; end if;
  insert into public.workspaces(name,business_type,currency) values(cleaned_name,workspace_business_type,upper(btrim(workspace_currency))) returning id into new_workspace_id;
  insert into public.workspace_members(workspace_id,user_id,role) values(new_workspace_id,caller,'owner');
  return new_workspace_id;
end; $$;
revoke all on function public.create_workspace_for_current_user(text,text,text) from public, anon;
grant execute on function public.create_workspace_for_current_user(text,text,text) to authenticated;

-- Allow data inserts to select a workspace explicitly, but only one the caller belongs to.
create or replace function public.set_workspace_id_from_membership()
returns trigger language plpgsql security definer set search_path=public,auth as $$
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 if new.workspace_id is null or not exists(select 1 from public.workspace_members wm where wm.workspace_id=new.workspace_id and wm.user_id=auth.uid()) then
   raise exception 'Selected workspace membership is required';
 end if;
 return new;
end; $$;

-- Private profile-photo bucket. Files are stored under the authenticated user's UUID.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('profile-avatars','profile-avatars',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=true,file_size_limit=5242880,allowed_mime_types=array['image/jpeg','image/png','image/webp'];
drop policy if exists wsm_avatar_read_own on storage.objects;
create policy wsm_avatar_read_own on storage.objects for select to authenticated using(bucket_id='profile-avatars' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists wsm_avatar_insert_own on storage.objects;
create policy wsm_avatar_insert_own on storage.objects for insert to authenticated with check(bucket_id='profile-avatars' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists wsm_avatar_update_own on storage.objects;
create policy wsm_avatar_update_own on storage.objects for update to authenticated using(bucket_id='profile-avatars' and (storage.foldername(name))[1]=auth.uid()::text) with check(bucket_id='profile-avatars' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists wsm_avatar_delete_own on storage.objects;
create policy wsm_avatar_delete_own on storage.objects for delete to authenticated using(bucket_id='profile-avatars' and (storage.foldername(name))[1]=auth.uid()::text);
