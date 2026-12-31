-- Back to the plans before 31 December 2026. Refuses once somebody holds a plan, because its number of workspaces would be lost.
begin;
do $$ begin if exists(select 1 from public.wsm_subscription_periods where status in ('active','suspended') and (ends_at is null or ends_at>now())) then raise exception 'Somebody holds a plan with its number of workspaces. Keep this step.'; end if; end $$;
drop trigger wsm_keep_plan on public.workspaces; drop function public.wsm_keep_plan();
create or replace function public.wsm_workspace_tier(p_workspace uuid) returns integer language sql stable security definer set search_path=pg_catalog,public
as $$ select coalesce(max(tier),0) from public.wsm_subscription_periods where workspace_id=p_workspace and status='active' and starts_at<=now() and (ends_at is null or ends_at>now()) $$;
create or replace function public.create_workspace_for_current_user(workspace_name text,workspace_business_type text default 'general',workspace_currency text default 'NGN',workspace_country text default 'NG',workspace_timezone text default 'Africa/Lagos') returns uuid language plpgsql security definer set search_path=pg_catalog,public as $$
declare who uuid:=auth.uid(); id_new uuid; n text:=btrim(workspace_name); begin
 if who is null then raise exception 'Authentication required'; end if;
 perform pg_advisory_xact_lock(hashtextextended(who::text,0));
 if n is null or char_length(n) not between 2 and 100 then raise exception 'Workspace name must be between 2 and 100 characters'; end if;
 if workspace_business_type is null or workspace_business_type not in ('general','retail','services','education','freelance') then raise exception 'Unsupported business type'; end if;
 if not exists(select 1 from public.wsm_currencies where code=upper(btrim(workspace_currency))) then raise exception 'Unsupported currency'; end if;
 if not exists(select 1 from pg_timezone_names where name=workspace_timezone) then raise exception 'Unsupported time zone'; end if;
 if (select count(*) from public.workspace_members where user_id=who and role='owner')>=2 and not exists(select 1 from public.workspace_entitlements where user_id=who and status='active' and (expires_at is null or expires_at>now())) then raise exception 'FREE_WORKSPACE_LIMIT: Your two free workspaces have been used. Upgrade to create additional workspaces.'; end if;
 insert into public.workspaces(name,business_type,currency,country,timezone) values(n,workspace_business_type,upper(btrim(workspace_currency)),upper(workspace_country),workspace_timezone) returning id into id_new;
 insert into public.workspace_members(workspace_id,user_id,role) values(id_new,who,'owner'); return id_new; end $$;
CREATE OR REPLACE FUNCTION public.wsm_catalog()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
 select jsonb_agg(jsonb_build_object('code',p.code,'kind',p.kind,'tier',p.tier,'label',p.label,'period',p.period,'amount_kobo',public.wsm_price_at(p.code,now()),'fee_percent',public.wsm_fee_percent(),'fee_kobo',public.wsm_fee_kobo(public.wsm_price_at(p.code,now())),
  'next_price',(select jsonb_build_object('amount_kobo',n.amount_kobo,'from',n.valid_from) from public.wsm_plan_prices n where n.code=p.code and n.valid_from>now() order by n.valid_from limit 1)) order by p.kind,p.tier,p.code) from public.wsm_plans p where p.for_sale $function$;
drop function public.wsm_plan_scope(uuid,uuid); drop function public.wsm_workspace_allowance(uuid); drop function public.wsm_covering(uuid); drop function public.wsm_plan_holder(uuid,uuid); drop table public.wsm_plan_settings;
alter table public.wsm_plans drop column workspaces;
update public.wsm_plans p set label=v.l from (values ('basic_monthly','Basic Monthly PRO'),('growth_monthly','Growth Monthly PRO'),('business_monthly','Business Monthly PRO'),('enterprise_monthly','Enterprise Monthly PRO'),('basic_annual','Basic Annual PRO'),('growth_annual','Growth Annual PRO'),('business_annual','Business Annual PRO'),('enterprise_annual','Enterprise Annual PRO'),('lifetime_pro','Lifetime PRO'),('pro_monthly','Legacy WSM Pro Monthly'),('pro_annual','Legacy WSM Pro Annual'),('pro_lifetime','Legacy WSM Pro Lifetime')) v(c,l) where p.code=v.c;
update public.wsm_plan_limits l set name=v.n from (values(1,'Basic'),(2,'Growth'),(3,'Business'),(4,'Enterprise')) v(t,n) where l.tier=v.t;
update public.academy_lessons set steps=replace(replace(replace(replace(replace(steps::text,'On the Max and Ultra plans,','On the Business and Enterprise plans,'),'On the Max plan and above,','On the Business plan and above,'),'On the Pro plan and above,','On the Growth plan and above,'),'at least the Pro plan.','at least the Growth plan.'),
 'The free start has one workspace. A paid plan covers more of your own workspaces, up to its number. Change between them at the top of the page. Each has its own records.','You may own two workspaces without extra payment. Change between them at the top of the page. Each has its own plan and its own records.')::jsonb
 where steps::text ~ '(Max and Ultra plans|Max plan and above|Pro plan and above|at least the Pro plan|The free start has one workspace)';
commit;
