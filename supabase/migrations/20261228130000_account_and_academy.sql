-- WSM Pro Stages 7 and 9: Academy progress, and safe deletion of accounts and workspaces.
begin;
create table public.academy_progress(user_id uuid not null references auth.users(id) on delete cascade,lesson text not null check(lesson ~ '^[0-9]{2}$'),score integer not null check(score between 0 and 100),completed_at timestamptz not null default now(),primary key(user_id,lesson));
alter table public.academy_progress enable row level security; revoke all on public.academy_progress from public,anon,authenticated; grant select on public.academy_progress to authenticated; grant all on public.academy_progress to service_role;
create policy own_progress on public.academy_progress for select to authenticated using(user_id=auth.uid());

-- Team posts and past work stay when someone's account is closed; only their name is detached. The old rule refused to delete the account.
alter table public.wsm_team_collaboration alter column created_by drop not null, drop constraint wsm_team_collaboration_created_by_fkey, add constraint wsm_team_collaboration_created_by_fkey foreign key(created_by) references auth.users(id) on delete set null;
create or replace function public.wsm_guard_team_collaboration_write() returns trigger language plpgsql security definer set search_path=pg_catalog,public,auth as $$ begin
 if tg_op='UPDATE' and new.created_by is null and old.created_by is not null and not exists(select 1 from auth.users where id=old.created_by) then return new; end if;
 if tg_op='INSERT' then if auth.uid() is null or new.created_by is distinct from auth.uid() then raise exception 'Collaboration creator must be the authenticated user.' using errcode='42501'; end if;
 elsif tg_op='UPDATE' then
  if new.workspace_id is distinct from old.workspace_id then raise exception 'A collaboration record cannot be moved to another workspace.' using errcode='42501'; end if;
  if new.created_by is distinct from old.created_by then raise exception 'A collaboration record creator cannot be changed.' using errcode='42501'; end if;
  new.updated_at:=now(); end if;
 if auth.uid() is null or not public.wsm_is_current_user_workspace_member(new.workspace_id) then raise exception 'You must be an active member of this workspace.' using errcode='42501'; end if;
 return new; end $$;
create function public.wsm_delete_workspace(p_workspace uuid,p_actor uuid,p_name text) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$ declare w public.workspaces; begin
 perform pg_advisory_xact_lock(hashtextextended('wsm-team:'||p_workspace::text,0));
 if not exists(select 1 from public.workspace_members where workspace_id=p_workspace and user_id=p_actor and role='owner') then return jsonb_build_object('ok',false,'code','OWNER_REQUIRED'); end if;
 select * into w from public.workspaces where id=p_workspace; if btrim(p_name) is distinct from btrim(w.name) then return jsonb_build_object('ok',false,'code','NAME_DOES_NOT_MATCH'); end if;
 if exists(select 1 from public.workspace_members where workspace_id=p_workspace and role='owner' and user_id<>p_actor) then return jsonb_build_object('ok',false,'code','OTHER_OWNERS'); end if;
 insert into public.audit_events(workspace_id,actor_user_id,action,entity_type,entity_id) values(null,p_actor,'workspace.deleted','workspace',p_workspace::text);
 delete from public.workspaces where id=p_workspace; return jsonb_build_object('ok',true); end $$;
-- What stands in the way of closing an account, and what would go with it.
create function public.wsm_account_check(p_user uuid) returns jsonb language sql stable security definer set search_path=pg_catalog,public as $$
 with o as (select w.id,w.name,(select count(*) from public.workspace_members x where x.workspace_id=w.id and x.user_id<>p_user) others,exists(select 1 from public.workspace_members x where x.workspace_id=w.id and x.user_id<>p_user and x.role='owner') has_owner,public.wsm_workspace_tier(w.id) tier from public.workspaces w join public.workspace_members m on m.workspace_id=w.id where m.user_id=p_user and m.role='owner')
 select jsonb_build_object('blocked_by',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name,'members',others)) from o where others>0 and not has_owner),'[]'),'will_delete',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name,'paid_plan',tier>0)) from o where others=0),'[]')) $$;
create function public.wsm_prepare_account_deletion(p_user uuid) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$ declare c jsonb; begin
 perform 1 from public.workspace_members where user_id=p_user for update; c:=public.wsm_account_check(p_user); if jsonb_array_length(c->'blocked_by')>0 then return c||jsonb_build_object('ok',false,'code','WORKSPACES_NEED_OWNER'); end if;
 delete from public.workspaces where id in (select (x->>'id')::uuid from jsonb_array_elements(c->'will_delete') x);
 insert into public.audit_events(workspace_id,action,entity_type) values(null,'account.deleted','account'); return jsonb_build_object('ok',true,'workspaces',jsonb_array_length(c->'will_delete')); end $$;
-- For the person who runs WSM Pro: counts and payments that need a decision. No customer records.
create function public.wsm_platform_overview() returns jsonb language sql stable security definer set search_path=pg_catalog,public as $$ select jsonb_build_object('workspaces',(select count(*) from public.workspaces),'members',(select count(distinct user_id) from public.workspace_members),'new_workspaces_30d',(select count(*) from public.workspaces where created_at>now()-interval '30 days'),
 'plans',(select coalesce(jsonb_object_agg(t,n),'{}') from (select public.wsm_workspace_tier(id) t,count(*) n from public.workspaces group by 1) x),'ai_drafts_month',(select count(*) from public.wsm_ai_drafts where status='used' and month=date_trunc('month',now() at time zone 'utc')::date),
 'whatsapp_numbers',(select count(*) from public.wsm_whatsapp_channels where status='active'),'failed_messages_7d',(select count(*) from public.messages where delivery_status='failed' and created_at>now()-interval '7 days'),
 'review',(select coalesce(jsonb_agg(x),'[]') from (select reference,product_code,amount_kobo,status,review_reason,dispute_state,created_at from public.wsm_billing_orders where status='review' or review_reason is not null or dispute_state='open' order by created_at desc limit 50) x)) $$;
do $$ declare f record; begin for f in select p.oid::regprocedure s from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('wsm_delete_workspace','wsm_account_check','wsm_prepare_account_deletion','wsm_platform_overview')
 loop execute format('revoke all on function %s from public,anon,authenticated',f.s); execute format('grant execute on function %s to service_role',f.s); end loop; end $$;
commit;
