-- WSM Pro Stage 2, step 1 of 3: workspace subscriptions, orders, refunds and disputes.
-- Replaces the older Paystack files, which are removed. Adds tables and functions; deletes no customer data.
begin;

-- WSM-051: the server itself (service role) must be able to record audit events and incoming messages.
create or replace function public.set_workspace_id_from_membership() returns trigger language plpgsql security definer set search_path=public,auth as $$
begin
 if auth.uid() is null and coalesce(auth.role(),'')='service_role' then
  if new.workspace_id is null and tg_table_name<>'audit_events' then raise exception 'Please select a workspace before creating this record.'; end if; return new; end if;
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 if new.workspace_id is null then raise exception 'Please select a workspace before creating this record.'; end if;
 if not exists(select 1 from public.workspace_members wm where wm.workspace_id=new.workspace_id and wm.user_id=auth.uid()) then raise exception 'You do not have access to the selected workspace.'; end if;
 return new; end $$;

-- One price list. Every price has a start and an optional end, so a scheduled price change needs no code change.
create table public.wsm_plans(
 code text primary key, kind text not null check(kind in ('core','workspace')), tier integer not null check(tier between 0 and 4),
 label text not null, period text not null check(period in ('month','year','lifetime')), for_sale boolean not null default true);
create table public.wsm_plan_prices(
 code text not null references public.wsm_plans(code), amount_kobo bigint not null check(amount_kobo>0), currency text not null default 'NGN' check(currency='NGN'),
 valid_from timestamptz not null default '2026-01-01', valid_until timestamptz, primary key(code,valid_from), check(valid_until is null or valid_until>valid_from));
insert into public.wsm_plans(code,kind,tier,label,period,for_sale) values
 ('basic_monthly','core',1,'Basic Monthly PRO','month',true),('growth_monthly','core',2,'Growth Monthly PRO','month',true),
 ('business_monthly','core',3,'Business Monthly PRO','month',true),('enterprise_monthly','core',4,'Enterprise Monthly PRO','month',true),
 ('basic_annual','core',1,'Basic Annual PRO','year',true),('growth_annual','core',2,'Growth Annual PRO','year',true),
 ('business_annual','core',3,'Business Annual PRO','year',true),('enterprise_annual','core',4,'Enterprise Annual PRO','year',true),
 ('lifetime_pro','core',4,'Lifetime PRO','lifetime',true),
 ('pro_monthly','core',4,'Legacy WSM Pro Monthly','month',false),('pro_annual','core',4,'Legacy WSM Pro Annual','year',false),('pro_lifetime','core',4,'Legacy WSM Pro Lifetime','lifetime',false),
 ('workspace_monthly','workspace',0,'Additional workspaces, monthly','month',true),('workspace_annual','workspace',0,'Additional workspaces, annual','year',true);
insert into public.wsm_plan_prices(code,amount_kobo,valid_from,valid_until) values
 ('basic_monthly',750000,'2026-01-01',null),('growth_monthly',1500000,'2026-01-01',null),('business_monthly',3000000,'2026-01-01',null),('enterprise_monthly',6000000,'2026-01-01',null),
 ('basic_annual',7500000,'2026-01-01',null),('growth_annual',15000000,'2026-01-01',null),('business_annual',30000000,'2026-01-01',null),('enterprise_annual',60000000,'2026-01-01',null),
 ('lifetime_pro',100000000,'2026-01-01','2027-01-07 18:19:00+01'),('lifetime_pro',150000000,'2027-01-07 18:19:00+01',null),
 ('pro_monthly',800000,'2026-01-01',null),('pro_annual',2500000,'2026-01-01',null),('pro_lifetime',35000000,'2026-01-01',null),
 ('workspace_monthly',250000,'2026-01-01',null),('workspace_annual',2500000,'2026-01-01',null);

-- An order is written before the customer goes to Paystack. Payment is accepted only against an order.
-- Orders outlive the user and the workspace: they are financial records.
create table public.wsm_billing_orders(
 id uuid primary key default gen_random_uuid(), reference text not null unique check(length(reference) between 8 and 120),
 workspace_id uuid references public.workspaces(id) on delete set null, user_id uuid references auth.users(id) on delete set null,
 product_code text not null references public.wsm_plans(code), currency text not null default 'NGN',
 price_kobo bigint not null check(price_kobo>0), credit_kobo bigint not null default 0 check(credit_kobo>=0), amount_kobo bigint not null check(amount_kobo>=0),
 credit_sources jsonb not null default '[]'::jsonb,
 status text not null default 'pending' check(status in ('pending','paid','review','refunded','partly_refunded','disputed')),
 review_reason text, refunded_kobo bigint not null default 0 check(refunded_kobo>=0), dispute_state text check(dispute_state in ('open','won','lost')),
 created_at timestamptz not null default now(), paid_at timestamptz, updated_at timestamptz not null default now());
create index wsm_billing_orders_workspace_idx on public.wsm_billing_orders(workspace_id,created_at desc);
create index wsm_billing_orders_user_idx on public.wsm_billing_orders(user_id,created_at desc);

-- Access is a list of periods. The current plan is the highest live period, so a cheaper purchase can never replace a better plan.
create table public.wsm_subscription_periods(
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 order_id uuid not null references public.wsm_billing_orders(id), product_code text not null references public.wsm_plans(code), tier integer not null check(tier between 1 and 4),
 starts_at timestamptz not null, ends_at timestamptz, value_kobo bigint not null check(value_kobo>=0),
 status text not null default 'active' check(status in ('active','converted','suspended','revoked')),
 converted_to uuid references public.wsm_subscription_periods(id), converted_kobo bigint not null default 0, suspended_at timestamptz,
 created_at timestamptz not null default now(), check(ends_at is null or ends_at>=starts_at));
create index wsm_subscription_periods_live_idx on public.wsm_subscription_periods(workspace_id,status,starts_at,ends_at);

-- Every provider notice once. No payloads are kept.
create table public.wsm_billing_events(
 event_key text primary key, event_type text not null, reference text, outcome jsonb not null default '{}'::jsonb, received_at timestamptz not null default now());

alter table public.wsm_plans enable row level security; alter table public.wsm_plan_prices enable row level security; alter table public.wsm_billing_orders enable row level security;
alter table public.wsm_subscription_periods enable row level security; alter table public.wsm_billing_events enable row level security;
revoke all on public.wsm_plans,public.wsm_plan_prices,public.wsm_billing_orders,public.wsm_subscription_periods,public.wsm_billing_events from public,anon,authenticated;
grant all on public.wsm_plans,public.wsm_plan_prices,public.wsm_billing_orders,public.wsm_subscription_periods,public.wsm_billing_events to service_role;

create function public.wsm_price_at(p_code text,p_at timestamptz) returns bigint language sql stable security definer set search_path=pg_catalog,public
as $$ select amount_kobo from public.wsm_plan_prices where code=p_code and valid_from<=p_at and (valid_until is null or valid_until>p_at) order by valid_from desc limit 1 $$;
create function public.wsm_period_length(p_period text) returns interval language sql immutable set search_path=pg_catalog as $$ select case p_period when 'month' then interval '1 month' when 'year' then interval '1 year' end $$;
create function public.wsm_workspace_tier(p_workspace uuid) returns integer language sql stable security definer set search_path=pg_catalog,public
as $$ select coalesce(max(tier),0) from public.wsm_subscription_periods where workspace_id=p_workspace and status='active' and starts_at<=now() and (ends_at is null or ends_at>now()) $$;
-- What is left of a period, in kobo.
create function public.wsm_unused_kobo(p public.wsm_subscription_periods,p_at timestamptz) returns bigint language sql immutable set search_path=pg_catalog
as $$ select case when p.status<>'active' or p.ends_at is null or p.ends_at<=p_at or p.ends_at=p.starts_at then 0
 else floor(p.value_kobo*(extract(epoch from p.ends_at-greatest(p.starts_at,p_at))/extract(epoch from p.ends_at-p.starts_at)))::bigint end $$;

-- The single place where a purchase is worked out. The page, the order and the activation all use it.
create function public.wsm_quote(p_workspace uuid,p_product text,p_at timestamptz default now()) returns jsonb language plpgsql stable security definer set search_path=pg_catalog,public as $$
declare pl public.wsm_plans; price bigint; credit bigint:=0; charge bigint; sources jsonb:='[]'; begins timestamptz; base_end timestamptz; ends timestamptz; current_tier integer; kind text;
begin
 select * into pl from public.wsm_plans where code=p_product;
 if not found or not pl.for_sale or pl.kind<>'core' then return jsonb_build_object('ok',false,'code','PRODUCT_NOT_AVAILABLE','message','This plan is not available.'); end if;
 if exists(select 1 from public.wsm_subscription_periods where workspace_id=p_workspace and status in ('active','suspended') and ends_at is null) then
  return jsonb_build_object('ok',false,'code','LIFETIME_ALREADY_OWNED','message','This workspace already has lifetime access. There is nothing more to buy.'); end if;
 if exists(select 1 from public.wsm_subscription_periods where workspace_id=p_workspace and status='suspended') then
  return jsonb_build_object('ok',false,'code','PAYMENT_DISPUTED','message','A payment for this workspace is disputed. New purchases reopen when it is settled.'); end if;
 price:=public.wsm_price_at(p_product,p_at); current_tier:=public.wsm_workspace_tier(p_workspace);
 -- A better plan (or lifetime) turns what is left of lower plans into credit. Equal or better plans keep running first.
 select coalesce(sum(u),0),coalesce(jsonb_agg(jsonb_build_object('period_id',id,'kobo',u)),'[]') into credit,sources from (
  select s.id,public.wsm_unused_kobo(s,p_at) u from public.wsm_subscription_periods s where s.workspace_id=p_workspace and s.status='active' and s.ends_at>p_at and (s.tier<pl.tier or pl.period='lifetime')) x where u>0;
 if pl.period='lifetime' then begins:=p_at; else
  select greatest(p_at,coalesce(max(ends_at),p_at)) into begins from public.wsm_subscription_periods where workspace_id=p_workspace and status='active' and ends_at>p_at and tier>=pl.tier; end if;
 charge:=greatest(price-credit,0); if charge<10000 then charge:=0; end if; -- Paystack cannot take a few naira, so a remainder under 100 naira is waived.
 if pl.period<>'lifetime' then base_end:=begins+public.wsm_period_length(pl.period);
  ends:=case when charge+credit>price then begins+(base_end-begins)*((charge+credit)::numeric/price)::float8 else base_end end; end if;
 kind:=case when pl.period='lifetime' then 'lifetime' when begins>p_at and pl.tier<current_tier then 'downgrade_scheduled' when begins>p_at then 'renewal' when current_tier>0 and pl.tier>current_tier then 'upgrade' else 'new' end;
 return jsonb_build_object('ok',true,'productCode',p_product,'label',pl.label,'tier',pl.tier,'kind',kind,'currency','NGN','priceKobo',price,'creditKobo',credit,'chargeKobo',charge,'startsAt',begins,'endsAt',ends,'sources',sources);
end $$;

create function public.wsm_create_order(p_workspace uuid,p_user uuid,p_product text,p_reference text) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare q jsonb; pl public.wsm_plans; price bigint; o public.wsm_billing_orders;
begin
 if not exists(select 1 from public.workspace_members where workspace_id=p_workspace and user_id=p_user and role in ('owner','admin')) then return jsonb_build_object('ok',false,'code','BILLING_ROLE_REQUIRED','message','Only a workspace owner or administrator can buy a plan.'); end if;
 perform pg_advisory_xact_lock(hashtextextended('wsm-billing:'||p_workspace::text,0));
 select * into pl from public.wsm_plans where code=p_product and for_sale;
 if not found then return jsonb_build_object('ok',false,'code','PRODUCT_NOT_AVAILABLE','message','This plan is not available.'); end if;
 if pl.kind='workspace' then price:=public.wsm_price_at(p_product,now());
  insert into public.wsm_billing_orders(reference,workspace_id,user_id,product_code,price_kobo,amount_kobo) values(p_reference,p_workspace,p_user,p_product,price,price) returning * into o;
  q:=jsonb_build_object('ok',true,'productCode',p_product,'label',pl.label,'kind','addon','currency','NGN','priceKobo',price,'creditKobo',0,'chargeKobo',price);
 else q:=public.wsm_quote(p_workspace,p_product,now()); if not (q->>'ok')::boolean then return q; end if;
  insert into public.wsm_billing_orders(reference,workspace_id,user_id,product_code,price_kobo,credit_kobo,amount_kobo,credit_sources)
  values(p_reference,p_workspace,p_user,p_product,(q->>'priceKobo')::bigint,(q->>'creditKobo')::bigint,(q->>'chargeKobo')::bigint,q->'sources') returning * into o; end if;
 return (q-'sources')||jsonb_build_object('reference',o.reference,'orderId',o.id);
end $$;

-- Called only after the server has confirmed the payment with Paystack. Safe to repeat.
create function public.wsm_activate_order(p_reference text,p_amount_kobo bigint,p_currency text,p_paid_at timestamptz default now()) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare o public.wsm_billing_orders; pl public.wsm_plans; q jsonb; s public.wsm_subscription_periods; used jsonb:='[]'; item jsonb; fresh boolean; part bigint; credit bigint:=0; value bigint; begins timestamptz; base_end timestamptz; ends timestamptz; new_id uuid:=gen_random_uuid(); reason text; ent public.workspace_entitlements;
begin
 select * into o from public.wsm_billing_orders where reference=p_reference;
 if not found then return jsonb_build_object('activated',false,'code','ORDER_NOT_FOUND'); end if;
 perform pg_advisory_xact_lock(hashtextextended('wsm-billing:'||coalesce(o.workspace_id,o.id)::text,0));
 select * into o from public.wsm_billing_orders where id=o.id for update;
 if o.status<>'pending' then return jsonb_build_object('activated',o.status in ('paid','partly_refunded'),'already_processed',true,'status',o.status,'code',case when o.status='review' then 'ORDER_IN_REVIEW' end,'product_code',o.product_code); end if;
 select * into pl from public.wsm_plans where code=o.product_code;
 reason:=case when p_currency is distinct from o.currency then 'wrong currency' when p_amount_kobo is distinct from o.amount_kobo then 'amount paid does not match the order'
  when o.workspace_id is null then 'the workspace was deleted before payment' when pl.kind='workspace' and o.user_id is null then 'the user was deleted before payment' end;
 if reason is null and pl.kind='core' and exists(select 1 from public.wsm_subscription_periods where workspace_id=o.workspace_id and status in ('active','suspended') and ends_at is null) then reason:='the workspace already has lifetime access'; end if;
 if reason is null and pl.kind='core' then
  -- The quoted credit holds for one day. After that only what is really unused counts, so an old checkout cannot reuse spent time.
  fresh:=coalesce(p_paid_at,now())<=o.created_at+interval '1 day';
  for s in select * from public.wsm_subscription_periods where workspace_id=o.workspace_id and status='active' and ends_at>now() and (tier<pl.tier or pl.period='lifetime') for update loop
   part:=public.wsm_unused_kobo(s,now());
   if fresh then part:=greatest(part,coalesce((select (x->>'kobo')::bigint from jsonb_array_elements(o.credit_sources) x where x->>'period_id'=s.id::text),0)); end if;
   credit:=credit+part; used:=used||jsonb_build_array(jsonb_build_object('id',s.id,'kobo',part)); end loop;
  value:=p_amount_kobo+credit; if o.amount_kobo=0 and credit<o.credit_kobo-10000 then reason:='the credit for this order was already used'; end if;
  if pl.period='lifetime' and value<o.price_kobo-10000 then reason:='the credit for this order was already used'; end if;
  if not fresh and pl.period='lifetime' and public.wsm_price_at(o.product_code,coalesce(p_paid_at,now()))>o.price_kobo then reason:='the checkout was paid after its offer ended'; end if;
 end if;
 if reason is not null then update public.wsm_billing_orders set status='review',review_reason=reason,paid_at=p_paid_at,updated_at=now() where id=o.id;
  return jsonb_build_object('activated',false,'code','ORDER_IN_REVIEW','reason',reason); end if;
 if pl.kind='workspace' then
  select * into ent from public.workspace_entitlements where user_id=o.user_id for update;
  ends:=greatest(coalesce(ent.expires_at,now()),now())+public.wsm_period_length(pl.period);
  insert into public.workspace_entitlements(user_id,plan_code,status,expires_at,updated_at) values(o.user_id,o.product_code,'active',ends,now())
  on conflict(user_id) do update set plan_code=excluded.plan_code,status='active',expires_at=excluded.expires_at,updated_at=now();
 else
  if pl.period='lifetime' then begins:=now(); else select greatest(now(),coalesce(max(ends_at),now())) into begins from public.wsm_subscription_periods where workspace_id=o.workspace_id and status='active' and ends_at>now() and tier>=pl.tier;
   base_end:=begins+public.wsm_period_length(pl.period);
   -- Time follows value: full price buys the full period, extra credit buys extra days.
   ends:=case when value between o.price_kobo-10000 and o.price_kobo then base_end else begins+(base_end-begins)*(value::numeric/o.price_kobo)::float8 end; end if;
  insert into public.wsm_subscription_periods(id,workspace_id,order_id,product_code,tier,starts_at,ends_at,value_kobo) values(new_id,o.workspace_id,o.id,o.product_code,pl.tier,begins,ends,value);
  for item in select * from jsonb_array_elements(used) loop
   update public.wsm_subscription_periods set status='converted',converted_to=new_id,converted_kobo=(item->>'kobo')::bigint,ends_at=greatest(starts_at,least(ends_at,now())) where id=(item->>'id')::uuid; end loop;
 end if;
 update public.wsm_billing_orders set status='paid',paid_at=coalesce(p_paid_at,now()),updated_at=now() where id=o.id;
 insert into public.audit_events(workspace_id,action,entity_type,entity_id,metadata) values(o.workspace_id,'billing.activated','order',o.id::text,jsonb_build_object('product',o.product_code,'amount_kobo',p_amount_kobo));
 return jsonb_build_object('activated',true,'already_processed',false,'product_code',o.product_code,'starts_at',begins,'expires_at',ends);
end $$;

-- Takes value back out of a period. If that value had already moved into a better plan, it is taken from there.
create function public.wsm_take_back(p_period uuid,p_kobo bigint,p_full boolean) returns void language plpgsql security definer set search_path=pg_catalog,public as $$
declare s public.wsm_subscription_periods; left_kobo bigint;
begin
 select * into s from public.wsm_subscription_periods where id=p_period for update; if not found or p_kobo<=0 or s.status='revoked' then return; end if;
 if s.status='converted' then update public.wsm_subscription_periods set value_kobo=greatest(value_kobo-p_kobo,0),converted_kobo=greatest(converted_kobo-p_kobo,0) where id=s.id; perform public.wsm_take_back(s.converted_to,least(p_kobo,s.converted_kobo),p_full); return; end if;
 left_kobo:=greatest(s.value_kobo-p_kobo,0);
 if s.ends_at is null then -- Lifetime has no length to shorten. A partial refund leaves it; a full refund of any payment behind it ends it.
  if left_kobo=0 or p_full then update public.wsm_subscription_periods set status='revoked',value_kobo=left_kobo,ends_at=greatest(starts_at,now()) where id=s.id;
   if left_kobo>0 then update public.wsm_billing_orders set review_reason='lifetime ended by a refund, but part of its price was kept',updated_at=now() where id=s.order_id; end if;
  else update public.wsm_subscription_periods set value_kobo=left_kobo where id=s.id; end if;
 elsif left_kobo=0 then update public.wsm_subscription_periods set status='revoked',value_kobo=0,ends_at=greatest(starts_at,least(ends_at,now())) where id=s.id;
 else update public.wsm_subscription_periods set value_kobo=left_kobo,ends_at=starts_at+(ends_at-starts_at)*(left_kobo::numeric/s.value_kobo)::float8 where id=s.id; end if;
end $$;

-- After a refund or a settled dispute, plans waiting behind the changed one move up or back so no paid day is lost or doubled.
create function public.wsm_requeue(p_workspace uuid) returns void language plpgsql security definer set search_path=pg_catalog,public as $$
declare s record; next_free timestamptz:=now(); shift interval;
begin
 if p_workspace is null or exists(select 1 from public.wsm_subscription_periods where workspace_id=p_workspace and (status='suspended' or (status='active' and ends_at is null))) then return; end if;
 for s in select id,starts_at,ends_at from public.wsm_subscription_periods where workspace_id=p_workspace and status='active' and ends_at>now() order by starts_at>now(),case when starts_at<=now() then -tier else 0 end,starts_at loop
  shift:=next_free-greatest(s.starts_at,now()); update public.wsm_subscription_periods set starts_at=starts_at+shift,ends_at=ends_at+shift where id=s.id; next_free:=s.ends_at+shift; end loop;
end $$;

create function public.wsm_apply_refund(p_event_key text,p_reference text,p_amount_kobo bigint,p_from_dispute boolean default false) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare o public.wsm_billing_orders; pl public.wsm_plans; total bigint; delta bigint; s record; result jsonb;
begin
 insert into public.wsm_billing_events(event_key,event_type,reference) values(p_event_key,case when p_from_dispute then 'dispute_refund' else 'refund' end,p_reference) on conflict do nothing;
 if not found then return jsonb_build_object('applied',false,'duplicate',true); end if;
 select * into o from public.wsm_billing_orders where reference=p_reference;
 if not found then delete from public.wsm_billing_events where event_key=p_event_key; return jsonb_build_object('applied',false,'code','ORDER_NOT_FOUND'); end if;
 perform pg_advisory_xact_lock(hashtextextended('wsm-billing:'||coalesce(o.workspace_id,o.id)::text,0)); select * into o from public.wsm_billing_orders where id=o.id for update;
 if p_amount_kobo is null or p_amount_kobo<=0 then result:=jsonb_build_object('applied',false,'code','NOTHING_TO_REFUND');
 elsif o.status='pending' then -- Refunded before access was given: close or flag the order so it cannot be activated later.
  update public.wsm_billing_orders set refunded_kobo=least(amount_kobo,p_amount_kobo),status=case when p_amount_kobo>=amount_kobo then 'refunded' else 'review' end,review_reason='refunded before activation',updated_at=now() where id=o.id; result:=jsonb_build_object('applied',true,'before_activation',true);
 else
  -- A lost dispute and its refund notice describe the same money, so they are not added together.
  total:=least(o.amount_kobo,case when p_from_dispute or o.dispute_state='lost' then greatest(o.refunded_kobo,p_amount_kobo) else o.refunded_kobo+p_amount_kobo end); delta:=total-o.refunded_kobo;
  select * into pl from public.wsm_plans where code=o.product_code;
  if delta>0 and o.status<>'review' then
   if pl.kind='workspace' then update public.workspace_entitlements set expires_at=greatest(now(),expires_at-public.wsm_period_length(pl.period)*(delta::numeric/o.price_kobo)::float8),updated_at=now() where user_id=o.user_id;
   else for s in select id from public.wsm_subscription_periods where order_id=o.id loop perform public.wsm_take_back(s.id,delta,total>=o.amount_kobo); end loop; perform public.wsm_requeue(o.workspace_id); end if; end if;
  update public.wsm_billing_orders set refunded_kobo=total,status=case when status='review' and total<amount_kobo then 'review' when total>=amount_kobo then 'refunded' else 'partly_refunded' end,updated_at=now() where id=o.id;
  insert into public.audit_events(workspace_id,action,entity_type,entity_id,metadata) values(o.workspace_id,'billing.refunded','order',o.id::text,jsonb_build_object('amount_kobo',delta));
  result:=jsonb_build_object('applied',true,'refunded_kobo',total,'full',total>=o.amount_kobo); end if;
 update public.wsm_billing_events set outcome=result where event_key=p_event_key; return result;
end $$;

-- Opening a dispute pauses the access it paid for. Winning restores it with the lost days added back. Losing is a refund.
create function public.wsm_apply_dispute(p_event_key text,p_reference text,p_action text,p_amount_kobo bigint default null) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare o public.wsm_billing_orders; pl public.wsm_plans; target uuid; hops integer; result jsonb;
begin
 if p_action not in ('open','won','lost') then return jsonb_build_object('applied',false,'code','UNKNOWN_ACTION'); end if;
 insert into public.wsm_billing_events(event_key,event_type,reference) values(p_event_key,'dispute_'||p_action,p_reference) on conflict do nothing;
 if not found then return jsonb_build_object('applied',false,'duplicate',true); end if;
 select * into o from public.wsm_billing_orders where reference=p_reference; if not found then delete from public.wsm_billing_events where event_key=p_event_key; return jsonb_build_object('applied',false,'code','ORDER_NOT_FOUND'); end if;
 perform pg_advisory_xact_lock(hashtextextended('wsm-billing:'||coalesce(o.workspace_id,o.id)::text,0)); select * into o from public.wsm_billing_orders where id=o.id for update;
 if (p_action='open' and o.dispute_state in ('open','lost')) or (p_action<>'open' and o.dispute_state in ('won','lost')) then result:=jsonb_build_object('applied',false,'code','ALREADY_HANDLED');
 else select * into pl from public.wsm_plans where code=o.product_code;
  -- Follow the money to the period that holds it now.
  select id into target from public.wsm_subscription_periods where order_id=o.id limit 1; hops:=0;
  while hops<50 and exists(select 1 from public.wsm_subscription_periods where id=target and status='converted') loop select converted_to into target from public.wsm_subscription_periods where id=target; hops:=hops+1; end loop;
  if p_action='open' then
   update public.wsm_subscription_periods set status='suspended',suspended_at=now() where id=target and status='active';
   if pl.kind='workspace' then update public.workspace_entitlements set status='inactive',updated_at=now() where user_id=o.user_id; end if;
   update public.wsm_billing_orders set dispute_state='open',status=case when status='paid' then 'disputed' else status end,updated_at=now() where id=o.id;
  else
   update public.wsm_subscription_periods set status='active',ends_at=ends_at+(now()-greatest(suspended_at,starts_at))*(case when suspended_at>=starts_at or now()>starts_at then 1 else 0 end),suspended_at=null where id=target and status='suspended';
   if pl.kind='workspace' then update public.workspace_entitlements set status='active',updated_at=now() where user_id=o.user_id and status='inactive'; end if;
   update public.wsm_billing_orders set dispute_state=p_action,status=case when status='disputed' then 'paid' else status end,updated_at=now() where id=o.id;
   if p_action='lost' then perform public.wsm_apply_refund(p_event_key||':refund',p_reference,coalesce(nullif(p_amount_kobo,0),o.amount_kobo),true); end if;
   perform public.wsm_requeue(o.workspace_id);
  end if;
  insert into public.audit_events(workspace_id,action,entity_type,entity_id) values(o.workspace_id,'billing.dispute_'||p_action,'order',o.id::text); result:=jsonb_build_object('applied',true,'state',p_action); end if;
 update public.wsm_billing_events set outcome=result where event_key=p_event_key; return result;
end $$;

-- Payments made before orders existed carry the user and product but no workspace. They go to the user's first owned workspace.
create function public.wsm_adopt_legacy_payment(p_reference text,p_user uuid,p_product text,p_amount_kobo bigint,p_currency text,p_created timestamptz,p_paid timestamptz) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare w uuid; price bigint;
begin
 if exists(select 1 from public.wsm_billing_orders where reference=p_reference) then return public.wsm_activate_order(p_reference,p_amount_kobo,p_currency,p_paid); end if;
 price:=public.wsm_price_at(p_product,p_created); if price is null or price<>p_amount_kobo or p_currency<>'NGN' then return jsonb_build_object('activated',false,'code','PAYMENT_DETAILS_MISMATCH'); end if;
 select workspace_id into w from public.workspace_members where user_id=p_user and role='owner' order by created_at,workspace_id limit 1; if w is null then return jsonb_build_object('activated',false,'code','WORKSPACE_REQUIRED'); end if;
 insert into public.wsm_billing_orders(reference,workspace_id,user_id,product_code,price_kobo,amount_kobo,created_at) values(p_reference,w,p_user,p_product,price,price,p_created) on conflict(reference) do nothing;
 return public.wsm_activate_order(p_reference,p_amount_kobo,p_currency,p_paid);
end $$;

create function public.wsm_billing_overview(p_workspace uuid,p_user uuid) returns jsonb language sql stable security definer set search_path=pg_catalog,public as $$
 select jsonb_build_object('tier',public.wsm_workspace_tier(p_workspace),
  'current',(select jsonb_build_object('plan_code',s.product_code,'label',p.label,'tier',s.tier,'started_at',s.starts_at,'expires_at',s.ends_at,'lifetime',s.ends_at is null) from public.wsm_subscription_periods s join public.wsm_plans p on p.code=s.product_code where s.workspace_id=p_workspace and s.status='active' and s.starts_at<=now() and (s.ends_at is null or s.ends_at>now()) order by s.tier desc,s.ends_at desc nulls first limit 1),
  -- Back-to-back periods of the same tier read as one end date.
  'paid_until',(select max(ends_at) from public.wsm_subscription_periods where workspace_id=p_workspace and status='active' and tier=public.wsm_workspace_tier(p_workspace)),
  'scheduled',coalesce((select jsonb_agg(jsonb_build_object('label',p.label,'tier',s.tier,'starts_at',s.starts_at,'ends_at',s.ends_at) order by s.starts_at) from public.wsm_subscription_periods s join public.wsm_plans p on p.code=s.product_code where s.workspace_id=p_workspace and s.status='active' and s.starts_at>now()),'[]'),
  'disputed',exists(select 1 from public.wsm_subscription_periods where workspace_id=p_workspace and status='suspended'),
  'addon',(select jsonb_build_object('plan_code',plan_code,'expires_at',expires_at,'status',case when status='active' and (expires_at is null or expires_at>now()) then 'active' else 'expired' end) from public.workspace_entitlements where user_id=p_user),
  'orders',coalesce((select jsonb_agg(x order by x.created_at desc) from (select reference,product_code,price_kobo,credit_kobo,amount_kobo,refunded_kobo,currency,status,paid_at,created_at from public.wsm_billing_orders where workspace_id=p_workspace and status<>'pending' order by created_at desc limit 20) x),'[]')) $$;

create function public.wsm_catalog() returns jsonb language sql stable security definer set search_path=pg_catalog,public as $$
 select jsonb_agg(jsonb_build_object('code',p.code,'kind',p.kind,'tier',p.tier,'label',p.label,'period',p.period,'amount_kobo',public.wsm_price_at(p.code,now()),
  'next_price',(select jsonb_build_object('amount_kobo',n.amount_kobo,'from',n.valid_from) from public.wsm_plan_prices n where n.code=p.code and n.valid_from>now() order by n.valid_from limit 1)) order by p.kind,p.tier,p.code) from public.wsm_plans p where p.for_sale $$;

-- The old one-plan-per-user function overwrote better plans.
drop function if exists public.activate_wsm_paystack_payment(uuid,text,text,bigint,text,timestamptz);
do $$ declare f record; begin for f in select p.oid::regprocedure s from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('wsm_price_at','wsm_period_length','wsm_workspace_tier','wsm_unused_kobo','wsm_quote','wsm_create_order','wsm_activate_order','wsm_take_back','wsm_requeue','wsm_apply_refund','wsm_apply_dispute','wsm_adopt_legacy_payment','wsm_billing_overview','wsm_catalog')
 loop execute format('revoke all on function %s from public,anon,authenticated',f.s); execute format('grant execute on function %s to service_role',f.s); end loop; end $$;
commit;
