-- WSM Pro Stage 2, step 2 of 3: plan limits and AI allowances held and enforced by the database.
begin;
create table public.wsm_plan_limits(tier integer primary key check(tier between 0 and 4), name text not null, contacts integer not null, tasks integer not null, products integer not null, message_templates integer not null, opportunities integer not null, ai_drafts_per_month integer not null);
insert into public.wsm_plan_limits values (0,'Free',50,50,50,10,15,10),(1,'Basic',1000,1000,100,100,250,100),(2,'Growth',5000,5000,500,500,1500,500),(3,'Business',25000,25000,2500,2500,10000,2000),(4,'Enterprise',100000,100000,10000,10000,50000,10000);

-- One row per draft request. It holds who and when, never the text.
create table public.wsm_ai_drafts(id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade, user_id uuid references auth.users(id) on delete set null,
 month date not null, status text not null default 'reserved' check(status in ('reserved','used','released')), provider text, created_at timestamptz not null default now(), finished_at timestamptz);
create index wsm_ai_drafts_month_idx on public.wsm_ai_drafts(workspace_id,month,status);
create index products_workspace_idx on public.products(workspace_id); create index message_templates_workspace_idx on public.message_templates(workspace_id);
alter table public.wsm_plan_limits enable row level security; alter table public.wsm_ai_drafts enable row level security;
revoke all on public.wsm_plan_limits,public.wsm_ai_drafts from public,anon,authenticated; grant all on public.wsm_plan_limits,public.wsm_ai_drafts to service_role;

-- Runs for every new record, however it arrives, so the limit cannot be passed by calling the database directly.
-- Records already saved are never touched: a workspace over its limit keeps everything and simply cannot add more.
create function public.wsm_enforce_record_limit() returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
declare cap integer; held bigint;
begin
 perform pg_advisory_xact_lock(hashtextextended('wsm-limit:'||tg_table_name||new.workspace_id::text,0));
 select (to_jsonb(l)->>tg_table_name)::integer into cap from public.wsm_plan_limits l where l.tier=public.wsm_workspace_tier(new.workspace_id);
 execute format('select count(*) from public.%I where workspace_id=$1',tg_table_name) into held using new.workspace_id;
 if held>=cap then raise exception 'PLAN_LIMIT_REACHED:%:%',tg_table_name,cap using errcode='P0001'; end if;
 return new; end $$;
do $$ declare t text; begin foreach t in array array['contacts','tasks','products','message_templates','opportunities'] loop
 execute format('create trigger zz_wsm_record_limit before insert on public.%I for each row execute function public.wsm_enforce_record_limit()',t); end loop; end $$;

create function public.wsm_ai_used(p_workspace uuid,p_month date) returns integer language sql volatile security definer set search_path=pg_catalog,public
as $$ select count(*)::integer from public.wsm_ai_drafts where workspace_id=p_workspace and month=p_month and (status='used' or (status='reserved' and created_at>now()-interval '5 minutes')) $$;
-- A draft is counted before the AI is called, so two people cannot both take the last one.
create function public.wsm_ai_reserve(p_workspace uuid,p_user uuid) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare m date:=date_trunc('month',now() at time zone 'utc')::date; cap integer; used integer; new_id uuid; who text;
begin
 select role into who from public.workspace_members where workspace_id=p_workspace and user_id=p_user; if who is null then return jsonb_build_object('ok',false,'code','WORKSPACE_ACCESS_DENIED'); end if;
 if who='auditor' then return jsonb_build_object('ok',false,'code','ROLE_READ_ONLY'); end if;
 perform pg_advisory_xact_lock(hashtextextended('wsm-ai:'||p_workspace::text,0));
 select ai_drafts_per_month into cap from public.wsm_plan_limits where tier=public.wsm_workspace_tier(p_workspace); used:=public.wsm_ai_used(p_workspace,m);
 if used>=cap then return jsonb_build_object('ok',false,'code','AI_ALLOWANCE_USED','used',used,'limit',cap,'resets_at',(m+interval '1 month') at time zone 'utc'); end if;
 insert into public.wsm_ai_drafts(workspace_id,user_id,month) values(p_workspace,p_user,m) returning id into new_id;
 return jsonb_build_object('ok',true,'id',new_id,'used',used+1,'limit',cap,'resets_at',(m+interval '1 month') at time zone 'utc'); end $$;
-- A failed draft is given back.
create function public.wsm_ai_finish(p_id uuid,p_ok boolean,p_provider text default null) returns void language sql security definer set search_path=pg_catalog,public
as $$ update public.wsm_ai_drafts set status=case when p_ok then 'used' else 'released' end,provider=left(p_provider,40),finished_at=now() where id=p_id and status='reserved' $$;

create function public.wsm_usage(p_workspace uuid,p_user uuid) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare m date:=date_trunc('month',now() at time zone 'utc')::date; l public.wsm_plan_limits; who text; result jsonb; t text; held bigint; records jsonb:='{}';
begin
 select role into who from public.workspace_members where workspace_id=p_workspace and user_id=p_user; if who is null then return null; end if;
 select * into l from public.wsm_plan_limits where tier=public.wsm_workspace_tier(p_workspace);
 foreach t in array array['contacts','tasks','products','message_templates','opportunities'] loop execute format('select count(*) from public.%I where workspace_id=$1',t) into held using p_workspace;
  records:=records||jsonb_build_object(t,jsonb_build_object('used',held,'limit',(to_jsonb(l)->>t)::integer)); end loop;
 result:=jsonb_build_object('tier',l.tier,'plan',l.name,'records',records,'ai',jsonb_build_object('used',public.wsm_ai_used(p_workspace,m),'limit',l.ai_drafts_per_month,'resets_at',(m+interval '1 month') at time zone 'utc'));
 -- Who used what is for workspace owners and administrators only.
 if who in ('owner','admin') then result:=result||jsonb_build_object(
  'members',coalesce((select jsonb_agg(jsonb_build_object('user_id',user_id,'used',n) order by n desc) from (select user_id,count(*) n from public.wsm_ai_drafts where workspace_id=p_workspace and month=m and status='used' group by user_id) x),'[]'),
  'history',coalesce((select jsonb_agg(jsonb_build_object('month',month,'used',n) order by month desc) from (select month,count(*) n from public.wsm_ai_drafts where workspace_id=p_workspace and status='used' and month>m-interval '6 months' group by month) x),'[]')); end if;
 return result; end $$;
do $$ declare f record; begin for f in select p.oid::regprocedure s from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('wsm_enforce_record_limit','wsm_ai_used','wsm_ai_reserve','wsm_ai_finish','wsm_usage')
 loop execute format('revoke all on function %s from public,anon,authenticated',f.s); execute format('grant execute on function %s to service_role',f.s); end loop; end $$;
commit;
