-- Undoes the account and Academy step. Academy progress is lost.
begin;
do $$ declare f record; begin for f in select p.oid::regprocedure s from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('wsm_delete_workspace','wsm_account_check','wsm_prepare_account_deletion','wsm_platform_overview') loop execute format('drop function %s',f.s); end loop; end $$;
create or replace function public.wsm_guard_team_collaboration_write() returns trigger language plpgsql security definer set search_path=pg_catalog,public,auth
as $$ begin
 if tg_op = 'INSERT' then if auth.uid() is null or new.created_by is distinct from auth.uid() then raise exception 'Collaboration creator must be the authenticated user.' using errcode = '42501'; end if;
 elsif tg_op = 'UPDATE' then
  if new.workspace_id is distinct from old.workspace_id then raise exception 'A collaboration record cannot be moved to another workspace.' using errcode = '42501'; end if;
  if new.created_by is distinct from old.created_by then raise exception 'A collaboration record creator cannot be changed.' using errcode = '42501'; end if;
  new.updated_at := now(); end if;
 if auth.uid() is null or not public.wsm_is_current_user_workspace_member(new.workspace_id) then raise exception 'You must be an active member of this workspace.' using errcode = '42501'; end if;
 return new; end; $$;
drop table public.academy_progress;
do $$ begin if exists(select 1 from public.wsm_team_collaboration where created_by is null) then raise exception 'Some team posts belong to closed accounts. Fix forward instead.'; end if; end $$;
alter table public.wsm_team_collaboration drop constraint wsm_team_collaboration_created_by_fkey, alter column created_by set not null, add constraint wsm_team_collaboration_created_by_fkey foreign key(created_by) references auth.users(id) on delete restrict;
commit;
