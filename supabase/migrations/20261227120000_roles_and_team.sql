-- WSM Pro Stage 2, step 3 of 3: roles enforced by the database, team management, safe invitations, linked records.
begin;
-- The one list of who may do what. Everyone in a workspace can read its business records.
create table public.wsm_role_permissions(resource text not null, role text not null, can_write boolean not null default false, can_delete boolean not null default false, primary key(resource,role));
insert into public.wsm_role_permissions select r.resource,x,true,x=any(r.del) from (values
 ('contacts',array['owner','admin','manager','sales','support','educator','department_head','data_protection'],array['owner','admin','manager','data_protection']),
 ('tasks',array['owner','admin','manager','sales','support','finance','educator','department_head','data_protection'],array['owner','admin','manager']),
 ('products',array['owner','admin','manager','finance','department_head'],array['owner','admin','manager']),
 ('message_templates',array['owner','admin','manager','sales','support','educator','department_head'],array['owner','admin','manager']),
 ('opportunities',array['owner','admin','manager','sales','department_head'],array['owner','admin','manager']),
 ('conversations',array['owner','admin','manager','sales','support','educator','department_head'],array['owner','admin']),
 ('messages',array['owner','admin','manager','sales','support','educator','department_head'],array['owner','admin']),
 ('orders',array['owner','admin','manager','sales','finance'],array['owner','admin']),
 ('subscriptions',array['owner','admin','finance'],array['owner','admin']),
 ('collaboration',array['owner','admin','manager','sales','support','finance','educator','department_head','data_protection'],array['owner','admin'])) r(resource,wr,del) cross join lateral unnest(r.wr) x;
alter table public.wsm_role_permissions enable row level security; revoke all on public.wsm_role_permissions from public,anon,authenticated; grant all on public.wsm_role_permissions to service_role;

create function public.wsm_can(p_workspace uuid,p_resource text,p_action text) returns boolean language sql stable security definer set search_path=pg_catalog,public
as $$ select exists(select 1 from public.workspace_members m join public.wsm_role_permissions r on r.role=m.role and r.resource=p_resource where m.workspace_id=p_workspace and m.user_id=auth.uid() and case p_action when 'write' then r.can_write when 'delete' then r.can_delete else false end) $$;
create function public.wsm_has_role(p_workspace uuid,p_roles text[]) returns boolean language sql stable security definer set search_path=pg_catalog,public
as $$ select exists(select 1 from public.workspace_members where workspace_id=p_workspace and user_id=auth.uid() and role=any(p_roles)) $$;

do $$ declare t text; begin foreach t in array array['contacts','tasks','products','message_templates','opportunities','conversations','messages','orders','subscriptions'] loop
 execute format('drop policy %I on public.%I',t||'_member_insert',t); execute format('drop policy %I on public.%I',t||'_member_update',t); execute format('drop policy %I on public.%I',t||'_member_delete',t);
 execute format('create policy %I on public.%I for insert to authenticated with check(public.wsm_can(workspace_id,%L,''write''))',t||'_role_insert',t,t);
 execute format('create policy %I on public.%I for update to authenticated using(public.wsm_can(workspace_id,%L,''write'')) with check(public.wsm_can(workspace_id,%L,''write''))',t||'_role_update',t,t,t);
 execute format('create policy %I on public.%I for delete to authenticated using(public.wsm_can(workspace_id,%L,''delete''))',t||'_role_delete',t,t); end loop; end $$;
-- Team notes: read-only roles cannot post, only owners and administrators post announcements and channels, and they can remove any note.
drop policy "workspace members create collaboration" on public.wsm_team_collaboration; drop policy "authors update collaboration" on public.wsm_team_collaboration; drop policy "authors delete collaboration" on public.wsm_team_collaboration;
create policy collaboration_role_insert on public.wsm_team_collaboration for insert to authenticated with check(created_by=auth.uid() and public.wsm_can(workspace_id,'collaboration','write') and (kind not in ('announcement','team_channel') or public.wsm_has_role(workspace_id,array['owner','admin'])));
create policy collaboration_author_update on public.wsm_team_collaboration for update to authenticated using(created_by=auth.uid() and public.wsm_can(workspace_id,'collaboration','write')) with check(created_by=auth.uid() and public.wsm_can(workspace_id,'collaboration','write') and (kind not in ('announcement','team_channel') or public.wsm_has_role(workspace_id,array['owner','admin'])));
create policy collaboration_delete on public.wsm_team_collaboration for delete to authenticated using((created_by=auth.uid() and public.wsm_is_current_user_workspace_member(workspace_id)) or public.wsm_can(workspace_id,'collaboration','delete'));
-- WSM-032: people in a workspace can see who else is in it. The activity record is for those who oversee it.
drop policy member_read_own_memberships on public.workspace_members;
create policy member_read_workspace_members on public.workspace_members for select to authenticated using(user_id=auth.uid() or public.is_workspace_member(workspace_id));
drop policy audit_member_select on public.audit_events;
create policy audit_oversight_select on public.audit_events for select to authenticated using(workspace_id is not null and public.wsm_has_role(workspace_id,array['owner','admin','auditor','data_protection']));

-- WSM-033: a record cannot move between workspaces or point at another workspace's records or people.
create function public.wsm_guard_links() returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
declare n jsonb:=to_jsonb(new); o jsonb:=case when tg_op='UPDATE' then to_jsonb(old) else '{}'::jsonb end; c record; ok boolean;
begin
 if tg_op='UPDATE' and new.workspace_id is distinct from old.workspace_id then raise exception 'A record cannot be moved to another workspace.' using errcode='42501'; end if;
 for c in select * from (values('contact_id','contacts'),('product_id','products'),('conversation_id','conversations')) v(col,tbl) loop
  if n->>c.col is not null and n->>c.col is distinct from o->>c.col then execute format('select exists(select 1 from public.%I where id=$1 and workspace_id=$2)',c.tbl) into ok using (n->>c.col)::uuid,new.workspace_id;
   if not ok then raise exception 'The linked record is not in this workspace.' using errcode='23514'; end if; end if; end loop;
 for c in select unnest(array['owner_user_id','assigned_to']) col loop
  if n->>c.col is not null and n->>c.col is distinct from o->>c.col and not exists(select 1 from public.workspace_members where workspace_id=new.workspace_id and user_id=(n->>c.col)::uuid) then raise exception 'That person is not in this workspace.' using errcode='23514'; end if; end loop;
 return new; end $$;
do $$ declare t text; begin foreach t in array array['contacts','tasks','products','message_templates','opportunities','conversations','messages','orders','subscriptions'] loop
 execute format('create trigger wsm_guard_links before insert or update on public.%I for each row execute function public.wsm_guard_links()',t); end loop; end $$;

create function public.wsm_team_list(p_workspace uuid,p_actor uuid) returns jsonb language sql stable security definer set search_path=pg_catalog,public as $$
 select case when exists(select 1 from public.workspace_members where workspace_id=p_workspace and user_id=p_actor) then (select jsonb_agg(jsonb_build_object('user_id',m.user_id,'role',m.role,'created_at',m.created_at,'name',nullif(left(u.raw_user_meta_data->>'full_name',80),''),
  -- Email addresses are shown to the people who manage the team, and to yourself.
  'email',case when m.user_id=p_actor or exists(select 1 from public.workspace_members a where a.workspace_id=p_workspace and a.user_id=p_actor and a.role in ('owner','admin')) then u.email end) order by m.created_at,m.user_id)
  from public.workspace_members m join auth.users u on u.id=m.user_id where m.workspace_id=p_workspace) end $$;

-- p_role null removes the person. Their records stay in the workspace.
create function public.wsm_set_member(p_workspace uuid,p_actor uuid,p_user uuid,p_role text) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare a text; r text;
begin
 perform pg_advisory_xact_lock(hashtextextended('wsm-team:'||p_workspace::text,0));
 select role into a from public.workspace_members where workspace_id=p_workspace and user_id=p_actor; select role into r from public.workspace_members where workspace_id=p_workspace and user_id=p_user;
 if a is null then return jsonb_build_object('ok',false,'code','WORKSPACE_ACCESS_DENIED'); end if; if r is null then return jsonb_build_object('ok',false,'code','MEMBER_NOT_FOUND'); end if;
 if p_role is not null and p_role not in ('owner','admin','manager','sales','support','finance','educator','department_head','auditor','data_protection') then return jsonb_build_object('ok',false,'code','INVALID_ROLE'); end if;
 if not (p_role is null and p_actor=p_user) then -- Anyone may leave. Everything else needs a manager of the team.
  if a not in ('owner','admin') then return jsonb_build_object('ok',false,'code','TEAM_ADMIN_REQUIRED'); end if;
  if a='admin' and (r in ('owner','admin') or p_role in ('owner','admin')) then return jsonb_build_object('ok',false,'code','OWNER_REQUIRED'); end if; end if;
 if r='owner' and p_role is distinct from 'owner' and (select count(*) from public.workspace_members where workspace_id=p_workspace and role='owner')<2 then return jsonb_build_object('ok',false,'code','LAST_OWNER'); end if;
 if p_role is null then
  update public.tasks set assigned_to=null where workspace_id=p_workspace and assigned_to=p_user; update public.conversations set assigned_to=null where workspace_id=p_workspace and assigned_to=p_user;
  update public.contacts set owner_user_id=null where workspace_id=p_workspace and owner_user_id=p_user; update public.opportunities set owner_user_id=null where workspace_id=p_workspace and owner_user_id=p_user;
  delete from public.wsm_workspace_invites where workspace_id=p_workspace and invited_by=p_user; delete from public.workspace_members where workspace_id=p_workspace and user_id=p_user;
 else update public.workspace_members set role=p_role where workspace_id=p_workspace and user_id=p_user; end if;
 insert into public.audit_events(workspace_id,actor_user_id,action,entity_type,entity_id,metadata) values(p_workspace,p_actor,case when p_role is null then 'member.removed' else 'member.role_changed' end,'member',p_user::text,jsonb_build_object('from',r,'to',p_role));
 return jsonb_build_object('ok',true,'role',p_role); end $$;

create function public.wsm_create_invite(p_workspace uuid,p_actor uuid,p_role text,p_hash text) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare a text; i public.wsm_workspace_invites;
begin
 perform pg_advisory_xact_lock(hashtextextended('wsm-team:'||p_workspace::text,0));
 select role into a from public.workspace_members where workspace_id=p_workspace and user_id=p_actor;
 if a is null or a not in ('owner','admin') then return jsonb_build_object('ok',false,'code','INVITE_NOT_ALLOWED'); end if;
 if p_role is null or p_role not in ('admin','manager','sales','support','finance','educator','department_head','auditor','data_protection') then return jsonb_build_object('ok',false,'code','INVALID_INVITE_ROLE'); end if;
 if p_role='admin' and a<>'owner' then return jsonb_build_object('ok',false,'code','OWNER_REQUIRED'); end if;
 if (select count(*) from public.wsm_workspace_invites where workspace_id=p_workspace and expires_at>now() and uses<max_uses)>=50 then return jsonb_build_object('ok',false,'code','TOO_MANY_INVITES'); end if;
 insert into public.wsm_workspace_invites(workspace_id,invited_by,token_hash,role,expires_at,max_uses) values(p_workspace,p_actor,p_hash,p_role,now()+interval '7 days',1) returning * into i;
 insert into public.audit_events(workspace_id,actor_user_id,action,entity_type,entity_id,metadata) values(p_workspace,p_actor,'invite.created','invite',i.id::text,jsonb_build_object('role',p_role));
 return jsonb_build_object('ok',true,'id',i.id,'expires_at',i.expires_at,'role',i.role); end $$;

-- Taking the invitation and joining happen together, so one code can never admit two people.
create function public.wsm_redeem_invite(p_hash text,p_user uuid) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare i public.wsm_workspace_invites; inviter text;
begin
 select * into i from public.wsm_workspace_invites where token_hash=p_hash for update;
 if not found then return jsonb_build_object('ok',false,'code','INVITE_INVALID_OR_EXPIRED'); end if;
 if exists(select 1 from public.workspace_members where workspace_id=i.workspace_id and user_id=p_user) then return jsonb_build_object('ok',true,'already_member',true,'workspace_id',i.workspace_id); end if;
 select role into inviter from public.workspace_members where workspace_id=i.workspace_id and user_id=i.invited_by;
 if i.expires_at<=now() or i.uses>=i.max_uses or inviter is null or inviter not in ('owner','admin') or (i.role='admin' and inviter<>'owner')
  or i.role not in ('admin','manager','sales','support','finance','educator','department_head','auditor','data_protection') then return jsonb_build_object('ok',false,'code','INVITE_INVALID_OR_EXPIRED'); end if;
 update public.wsm_workspace_invites set uses=uses+1 where id=i.id;
 insert into public.workspace_members(workspace_id,user_id,role) values(i.workspace_id,p_user,i.role);
 insert into public.audit_events(workspace_id,actor_user_id,action,entity_type,entity_id,metadata) values(i.workspace_id,p_user,'member.joined','member',p_user::text,jsonb_build_object('role',i.role));
 return jsonb_build_object('ok',true,'workspace_id',i.workspace_id,'role',i.role); end $$;
create function public.wsm_revoke_invite(p_workspace uuid,p_actor uuid,p_id uuid) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
begin
 if not exists(select 1 from public.workspace_members where workspace_id=p_workspace and user_id=p_actor and role in ('owner','admin')) then return jsonb_build_object('ok',false,'code','INVITE_NOT_ALLOWED'); end if;
 delete from public.wsm_workspace_invites where id=p_id and workspace_id=p_workspace and uses<max_uses; if not found then return jsonb_build_object('ok',false,'code','INVITE_NOT_FOUND'); end if;
 insert into public.audit_events(workspace_id,actor_user_id,action,entity_type,entity_id) values(p_workspace,p_actor,'invite.revoked','invite',p_id::text); return jsonb_build_object('ok',true); end $$;

-- Only the rights that are used. Row rules alone do not cover TRUNCATE.
revoke all on all tables in schema public from anon;
do $$ declare t text; begin
 foreach t in array array['contacts','tasks','products','message_templates','opportunities','conversations','messages','orders','subscriptions','wsm_team_collaboration'] loop execute format('revoke truncate,references,trigger on public.%I from authenticated',t); end loop;
 foreach t in array array['workspaces','workspace_members','audit_events'] loop execute format('revoke all on public.%I from authenticated',t); execute format('grant select on public.%I to authenticated',t); end loop; end $$;
do $$ declare f record; begin for f in select p.oid::regprocedure s,p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('wsm_can','wsm_has_role','wsm_guard_links','wsm_team_list','wsm_set_member','wsm_create_invite','wsm_redeem_invite','wsm_revoke_invite')
 loop execute format('revoke all on function %s from public,anon,authenticated',f.s); execute format('grant execute on function %s to service_role',f.s); if f.proname in ('wsm_can','wsm_has_role') then execute format('grant execute on function %s to authenticated',f.s); end if; end loop; end $$;
commit;
