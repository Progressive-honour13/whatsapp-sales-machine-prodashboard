-- The owner's plans of 31 December 2026: Starter, Pro, Max, Ultra and Lifetime PRO, each with its number of workspaces.
-- The inner codes (basic_monthly and so on) stay, so that orders, prices and payments keep pointing at the same plans. Prices and customer records do not change.
begin;
alter table public.wsm_plans add column workspaces integer check(workspaces>0); -- Empty means without a limit.
update public.wsm_plans p set workspaces=v.n,label=v.l from (values
 ('basic_monthly',2,'Starter, monthly'),('growth_monthly',7,'Pro, monthly'),('business_monthly',10,'Max, monthly'),('enterprise_monthly',20,'Ultra, monthly'),
 ('basic_annual',10,'Starter, yearly'),('growth_annual',20,'Pro, yearly'),('business_annual',30,'Max, yearly'),('enterprise_annual',40,'Ultra, yearly'),
 ('pro_monthly',20,'Earlier WSM Pro, monthly'),('pro_annual',40,'Earlier WSM Pro, yearly'),('pro_lifetime',null,'Earlier WSM Pro, lifetime')) v(c,n,l) where p.code=v.c;
update public.wsm_plan_limits l set name=v.n from (values(1,'Starter'),(2,'Pro'),(3,'Max'),(4,'Ultra')) v(t,n) where l.tier=v.t;
create table public.wsm_plan_settings(key text primary key,value integer not null check(value between 1 and 1000)); -- Workspaces a person may own without paying.
insert into public.wsm_plan_settings values('free_workspaces',1);
alter table public.wsm_plan_settings enable row level security; revoke all on public.wsm_plan_settings from public,anon,authenticated; grant all on public.wsm_plan_settings to service_role;

-- A plan is bought in one workspace, its home. Its holder is the buyer while an owner there, otherwise the owner who joined first.
create function public.wsm_plan_holder(p_workspace uuid,p_order uuid) returns uuid language sql stable security definer set search_path=pg_catalog,public as $$
 select m.user_id from public.workspace_members m where m.workspace_id=p_workspace and m.role='owner' order by (m.user_id is not distinct from (select user_id from public.wsm_billing_orders where id=p_order)) desc,m.created_at,m.user_id limit 1 $$;
-- Every live plan that covers a workspace: its own, or one of the same owner within the plan's number. The home counts first, then the owner's other workspaces from the oldest.
create function public.wsm_covering(p_workspace uuid) returns table(period_id uuid,home uuid,tier integer,ends_at timestamptz) language sql stable security definer set search_path=pg_catalog,public as $$
 select s.id,s.workspace_id,s.tier,s.ends_at from public.wsm_subscription_periods s where s.workspace_id=p_workspace and s.status='active' and s.starts_at<=now() and (s.ends_at is null or s.ends_at>now())
 union all
 select s.id,s.workspace_id,s.tier,s.ends_at from public.workspace_members me join public.workspace_members h on h.user_id=me.user_id and h.role='owner' and h.workspace_id<>p_workspace
  join public.wsm_subscription_periods s on s.workspace_id=h.workspace_id and s.status='active' and s.starts_at<=now() and (s.ends_at is null or s.ends_at>now()) join public.wsm_plans p on p.code=s.product_code
  where me.workspace_id=p_workspace and me.role='owner' and public.wsm_plan_holder(s.workspace_id,s.order_id)=me.user_id
  and (p.workspaces is null or (select count(*) from public.workspace_members o where o.user_id=me.user_id and o.role='owner' and o.workspace_id<>s.workspace_id and (o.created_at,o.workspace_id)<(me.created_at,me.workspace_id))+2<=p.workspaces) $$;
create or replace function public.wsm_workspace_tier(p_workspace uuid) returns integer language sql stable security definer set search_path=pg_catalog,public as $$ select coalesce(max(tier),0) from public.wsm_covering(p_workspace) $$;

-- How many workspaces a person may own. Someone who already owns more keeps them all.
create function public.wsm_workspace_allowance(p_user uuid) returns jsonb language sql stable security definer set search_path=pg_catalog,public as $$
 with held as (select s.tier,s.product_code,p.label,p.workspaces from public.workspace_members m join public.wsm_subscription_periods s on s.workspace_id=m.workspace_id and s.status='active' and s.starts_at<=now() and (s.ends_at is null or s.ends_at>now()) join public.wsm_plans p on p.code=s.product_code where m.user_id=p_user and m.role='owner' and public.wsm_plan_holder(s.workspace_id,s.order_id)=p_user),
 free as (select value n from public.wsm_plan_settings where key='free_workspaces'),addon as (select exists(select 1 from public.workspace_entitlements where user_id=p_user and status='active' and (expires_at is null or expires_at>now())) yes)
 select jsonb_build_object('used',(select count(*) from public.workspace_members where user_id=p_user and role='owner'),'free',(select n from free),'addon',(select yes from addon),
  'plan_limit',case when exists(select 1 from held where workspaces is null) then null else (select max(workspaces) from held) end,'unlimited',(select yes from addon) or exists(select 1 from held where workspaces is null),
  'limit',case when (select yes from addon) or exists(select 1 from held where workspaces is null) then null else greatest((select n from free),coalesce((select max(workspaces) from held),0)) end,
  'plan',(select label from held order by workspaces desc nulls first,tier desc limit 1)) $$;
create or replace function public.create_workspace_for_current_user(workspace_name text,workspace_business_type text default 'general',workspace_currency text default 'NGN',workspace_country text default 'NG',workspace_timezone text default 'Africa/Lagos') returns uuid language plpgsql security definer set search_path=pg_catalog,public as $$
declare who uuid:=auth.uid(); id_new uuid; n text:=btrim(workspace_name); a jsonb; begin
 if who is null then raise exception 'Authentication required'; end if;
 perform pg_advisory_xact_lock(hashtextextended(who::text,0));
 if n is null or char_length(n) not between 2 and 100 then raise exception 'Workspace name must be between 2 and 100 characters'; end if;
 if workspace_business_type is null or workspace_business_type not in ('general','retail','services','education','freelance') then raise exception 'Unsupported business type'; end if;
 if not exists(select 1 from public.wsm_currencies where code=upper(btrim(workspace_currency))) then raise exception 'Unsupported currency'; end if;
 if not exists(select 1 from pg_timezone_names where name=workspace_timezone) then raise exception 'Unsupported time zone'; end if;
 a:=public.wsm_workspace_allowance(who); if not (a->>'unlimited')::boolean and (a->>'used')::integer>=(a->>'limit')::integer then raise exception 'FREE_WORKSPACE_LIMIT: All % workspaces you may own are in use.',a->>'limit'; end if;
 insert into public.workspaces(name,business_type,currency,country,timezone) values(n,workspace_business_type,upper(btrim(workspace_currency)),upper(workspace_country),workspace_timezone) returning id into id_new;
 insert into public.workspace_members(workspace_id,user_id,role) values(id_new,who,'owner'); return id_new; end $$;

-- Where a purchase made in this workspace belongs: the workspace's own plan, else the plan that covers it, else the plan this person already holds, else here. One person therefore renews and upgrades one plan, wherever they stand.
create function public.wsm_plan_scope(p_workspace uuid,p_user uuid) returns jsonb language plpgsql stable security definer set search_path=pg_catalog,public as $$ declare h uuid; s public.wsm_subscription_periods; holder uuid; mine boolean; begin
 select workspace_id into h from public.wsm_subscription_periods where workspace_id=p_workspace and status in ('active','suspended') and (ends_at is null or ends_at>now()) limit 1;
 if h is null then select home into h from public.wsm_covering(p_workspace) order by tier desc,ends_at desc nulls first limit 1; end if;
 if h is null then select x.workspace_id into h from public.wsm_subscription_periods x join public.workspace_members m on m.workspace_id=x.workspace_id and m.user_id=p_user and m.role='owner' where x.status in ('active','suspended') and (x.ends_at is null or x.ends_at>now()) and public.wsm_plan_holder(x.workspace_id,x.order_id)=p_user and exists(select 1 from public.workspace_members where workspace_id=p_workspace and user_id=p_user and role='owner') order by x.tier desc,x.ends_at desc nulls first limit 1; end if;
 h:=coalesce(h,p_workspace);
 select * into s from public.wsm_subscription_periods where workspace_id=h and status='active' and starts_at<=now() and (ends_at is null or ends_at>now()) order by tier desc,ends_at desc nulls first limit 1;
 if s.id is not null then holder:=public.wsm_plan_holder(h,s.order_id); end if; mine:=holder is not distinct from p_user;
 return jsonb_build_object('home',h,'can_manage',exists(select 1 from public.workspace_members where workspace_id=h and user_id=p_user and role in ('owner','admin')),'covered',public.wsm_workspace_tier(p_workspace)>0,'workspaces',(select workspaces from public.wsm_plans where code=s.product_code),'has_plan',s.id is not null,'mine',mine,
  'home_name',case when exists(select 1 from public.workspace_members where workspace_id=h and user_id=p_user) then (select name from public.workspaces where id=h) end); end $$;
-- Deleting the home of a plan does not lose the plan while its holder owns another workspace: the plan moves there with its payments.
create function public.wsm_keep_plan() returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$ declare s record; next_home uuid; begin
 for s in select id,order_id from public.wsm_subscription_periods where workspace_id=old.id and status in ('active','suspended') and (ends_at is null or ends_at>now()) loop
  select m.workspace_id into next_home from public.workspace_members m where m.user_id=public.wsm_plan_holder(old.id,s.order_id) and m.role='owner' and m.workspace_id<>old.id order by m.created_at,m.workspace_id limit 1;
  if next_home is not null then update public.wsm_billing_orders set workspace_id=next_home where workspace_id=old.id; update public.wsm_subscription_periods set workspace_id=next_home where workspace_id=old.id; exit; end if; end loop; return old; end $$;
create trigger wsm_keep_plan before delete on public.workspaces for each row execute function public.wsm_keep_plan();

create or replace function public.wsm_catalog() returns jsonb language sql stable security definer set search_path=pg_catalog,public as $$
 select jsonb_agg(jsonb_build_object('code',p.code,'kind',p.kind,'tier',p.tier,'label',p.label,'period',p.period,'workspaces',p.workspaces,'amount_kobo',public.wsm_price_at(p.code,now()),'fee_percent',public.wsm_fee_percent(),'fee_kobo',public.wsm_fee_kobo(public.wsm_price_at(p.code,now())),
  'next_price',(select jsonb_build_object('amount_kobo',n.amount_kobo,'from',n.valid_from) from public.wsm_plan_prices n where n.code=p.code and n.valid_from>now() order by n.valid_from limit 1)) order by p.kind,p.tier,p.code) from public.wsm_plans p where p.for_sale $$;

-- Seven sentences in the Academy name the old plans. Nothing else in the lessons changes.
update public.academy_lessons set steps=replace(replace(replace(replace(replace(steps::text,'On the Business and Enterprise plans,','On the Max and Ultra plans,'),'On the Business plan and above,','On the Max plan and above,'),'On the Growth plan and above,','On the Pro plan and above,'),'at least the Growth plan.','at least the Pro plan.'),
 'You may own two workspaces without extra payment. Change between them at the top of the page. Each has its own plan and its own records.','The free start has one workspace. A paid plan covers more of your own workspaces, up to its number. Change between them at the top of the page. Each has its own records.')::jsonb
 where steps::text ~ '(Business and Enterprise plans|Business plan and above|Growth plan|You may own two workspaces without extra payment)';
do $$ declare f record; begin for f in select p.oid::regprocedure s from pg_proc p where p.pronamespace='public'::regnamespace and p.proname in ('wsm_plan_holder','wsm_covering','wsm_workspace_allowance','wsm_plan_scope','wsm_keep_plan','wsm_workspace_tier','wsm_catalog')
 loop execute format('revoke all on function %s from public,anon,authenticated',f.s); execute format('grant execute on function %s to service_role',f.s); end loop; end $$;
commit;
