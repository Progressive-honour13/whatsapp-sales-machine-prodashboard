-- Who is online, where a person is signed in, and what happened at the door. Written by the server only.
-- Kept for 90 days. An internet address shows a connection, never who a person is.
begin;
create table public.wsm_sessions(
 session_id uuid primary key, user_id uuid not null references auth.users(id) on delete cascade,
 started_at timestamptz not null default now(), last_seen timestamptz not null default now(), last_active timestamptz not null default now(),
 ended_at timestamptz, ended_by text check(ended_by in ('sign_out','signed_out_elsewhere','ended_by_person','expired')),
 ip inet, browser text check(length(browser)<=60), system text check(length(system)<=60), device text check(device in ('computer','phone','tablet','other')));
create index wsm_sessions_user_idx on public.wsm_sessions(user_id,last_seen desc); create index wsm_sessions_seen_idx on public.wsm_sessions(last_seen desc);
create table public.wsm_session_ips(session_id uuid not null references public.wsm_sessions(session_id) on delete cascade,ip inet not null,first_seen timestamptz not null default now(),last_seen timestamptz not null default now(),primary key(session_id,ip));
create table public.wsm_security_events(
 id bigint generated always as identity primary key, at timestamptz not null default now(), user_id uuid references auth.users(id) on delete cascade, session_id uuid,
 kind text not null check(kind in ('sign_in','sign_out','sign_in_failed','session_ended','session_expired','new_address','password_changed','reset_requested','registered')),
 who text check(length(who)<=80), ip inet, browser text check(length(browser)<=60), system text check(length(system)<=60));
create index wsm_security_events_at_idx on public.wsm_security_events(at desc); create index wsm_security_events_user_idx on public.wsm_security_events(user_id,at desc);
alter table public.wsm_sessions enable row level security; alter table public.wsm_session_ips enable row level security; alter table public.wsm_security_events enable row level security;
revoke all on public.wsm_sessions,public.wsm_session_ips,public.wsm_security_events from public,anon,authenticated; grant all on public.wsm_sessions,public.wsm_session_ips,public.wsm_security_events to service_role;

-- Called with each sign of life. Says whether the session may go on. A session ends 14 days after its last use, or 30 days after it began.
create function public.wsm_session_seen(p_user uuid,p_session uuid,p_ip text,p_browser text,p_system text,p_device text,p_active boolean) returns text language plpgsql security definer set search_path=pg_catalog,public as $$
declare s public.wsm_sessions; a inet:=p_ip::inet; fresh boolean; begin
 insert into public.wsm_sessions(session_id,user_id,ip,browser,system,device) values(p_session,p_user,a,left(p_browser,60),left(p_system,60),p_device) on conflict(session_id) do nothing returning * into s; fresh:=s.session_id is not null;
 if fresh then insert into public.wsm_security_events(user_id,session_id,kind,ip,browser,system) values(p_user,p_session,'sign_in',a,left(p_browser,60),left(p_system,60));
 else select * into s from public.wsm_sessions where session_id=p_session for update; if s.user_id<>p_user then return 'ended'; end if;
  if s.ended_at is not null then return 'ended'; end if;
  if s.last_seen<now()-interval '14 days' or s.started_at<now()-interval '30 days' then update public.wsm_sessions set ended_at=now(),ended_by='expired' where session_id=p_session; insert into public.wsm_security_events(user_id,session_id,kind,ip,browser,system) values(p_user,p_session,'session_expired',a,s.browser,s.system); return 'expired'; end if;
  update public.wsm_sessions set last_seen=now(),last_active=case when p_active then now() else last_active end,ip=coalesce(a,ip) where session_id=p_session; end if;
 if a is not null then insert into public.wsm_session_ips(session_id,ip) values(p_session,a) on conflict(session_id,ip) do update set last_seen=now() returning (xmax=0) into fresh;
  if fresh and exists(select 1 from public.wsm_session_ips where session_id=p_session and ip<>a) then insert into public.wsm_security_events(user_id,session_id,kind,ip,browser,system) values(p_user,p_session,'new_address',a,s.browser,s.system); end if; end if;
 return 'open'; end $$;
-- p_which: 'this' ends the given session, 'others' all but the given one. A person can end only their own.
create function public.wsm_session_end(p_user uuid,p_session uuid,p_which text,p_by text) returns integer language plpgsql security definer set search_path=pg_catalog,public as $$ declare n integer; begin
 with e as (update public.wsm_sessions set ended_at=now(),ended_by=p_by where user_id=p_user and ended_at is null and case when p_which='others' then session_id<>p_session else session_id=p_session end returning *), l as (insert into public.wsm_security_events(user_id,session_id,kind,ip,browser,system) select user_id,session_id,case when p_by='sign_out' then 'sign_out' else 'session_ended' end,ip,browser,system from e returning 1) select count(*) into n from l; return n; end $$;
create function public.wsm_session_state(s public.wsm_sessions) returns text language sql stable set search_path=pg_catalog,public as $$ select case when s.ended_at is not null or s.last_seen<now()-interval '150 seconds' then 'offline' when s.last_active<now()-interval '5 minutes' then 'idle' else 'online' end $$;
create function public.wsm_my_sessions(p_user uuid,p_session uuid) returns jsonb language sql stable security definer set search_path=pg_catalog,public as $$
 select jsonb_build_object('sessions',coalesce((select jsonb_agg(to_jsonb(x) order by x.this desc,x.last_seen desc) from (select s.session_id id,s.session_id=p_session this,public.wsm_session_state(s) state,s.started_at,s.last_seen,s.ended_at,s.ended_by,host(s.ip) ip,s.browser,s.system,s.device from public.wsm_sessions s where s.user_id=p_user order by s.last_seen desc limit 30) x),'[]'),
  'events',coalesce((select jsonb_agg(to_jsonb(x) order by x.at desc) from (select e.at,e.kind,host(e.ip) ip,e.browser,e.system from public.wsm_security_events e where e.user_id=p_user order by e.at desc limit 30) x),'[]')) $$;
create function public.wsm_security_note(p_user uuid,p_kind text,p_who text,p_ip text,p_browser text,p_system text) returns void language sql security definer set search_path=pg_catalog,public as $$
 insert into public.wsm_security_events(user_id,kind,who,ip,browser,system) values(p_user,p_kind,left(p_who,80),p_ip::inet,left(p_browser,60),left(p_system,60)) $$;
-- For the platform administrator: who is signed in and what happened at the door. No business record is touched.
create function public.adm_security_list(p_section text,p_status text,p_q text,p_limit integer,p_offset integer) returns jsonb language plpgsql stable security definer set search_path=pg_catalog,public as $$ declare q text:='%'||replace(replace(replace(coalesce(p_q,''),'\','\\'),'%','\%'),'_','\_')||'%'; r jsonb; begin
 if p_section='sessions' then select jsonb_build_object('total',(select count(*) from public.wsm_sessions s join auth.users u on u.id=s.user_id where (u.email ilike q or host(s.ip) ilike q) and (p_status is null or public.wsm_session_state(s)=p_status)),'data',coalesce(jsonb_agg(to_jsonb(x)),'[]')) into r from (
  select s.session_id id,u.email,public.wsm_session_state(s) state,s.started_at,s.last_seen,s.ended_at,s.ended_by,host(s.ip) ip,s.browser,s.system,s.device,(select jsonb_agg(host(i.ip) order by i.last_seen desc) from public.wsm_session_ips i where i.session_id=s.session_id) ips from public.wsm_sessions s join auth.users u on u.id=s.user_id where (u.email ilike q or host(s.ip) ilike q) and (p_status is null or public.wsm_session_state(s)=p_status) order by s.last_seen desc limit least(p_limit,200) offset p_offset) x;
 elsif p_section='security' then select jsonb_build_object('total',(select count(*) from public.wsm_security_events e left join auth.users u on u.id=e.user_id where (coalesce(u.email,e.who,'') ilike q or host(e.ip) ilike q) and (p_status is null or e.kind=p_status)),'data',coalesce(jsonb_agg(to_jsonb(x)),'[]')) into r from (
  select e.id,e.at,e.kind,coalesce(u.email,e.who) email,host(e.ip) ip,e.browser,e.system from public.wsm_security_events e left join auth.users u on u.id=e.user_id where (coalesce(u.email,e.who,'') ilike q or host(e.ip) ilike q) and (p_status is null or e.kind=p_status) order by e.at desc,e.id desc limit least(p_limit,200) offset p_offset) x; end if; return r; end $$;
create function public.wsm_security_tidy() returns integer language plpgsql security definer set search_path=pg_catalog,public as $$ declare n integer; m integer; begin
 delete from public.wsm_security_events where at<now()-interval '90 days'; get diagnostics n=row_count; delete from public.wsm_sessions where last_seen<now()-interval '90 days'; get diagnostics m=row_count; return n+m; end $$;
do $$ declare f record; begin for f in select p.oid::regprocedure s from pg_proc p where p.pronamespace='public'::regnamespace and p.proname in ('wsm_session_seen','wsm_session_end','wsm_session_state','wsm_my_sessions','wsm_security_note','adm_security_list','wsm_security_tidy')
 loop execute format('revoke all on function %s from public,anon,authenticated',f.s); execute format('grant execute on function %s to service_role',f.s); end loop; end $$;
commit;
