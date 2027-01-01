-- The owner's approved prices of 1 January 2027. A plan and Lifetime PRO cost exactly the price shown: no service fee is added to them.
-- Lifetime PRO: 1,000,000 naira as the introductory offer, 1,500,000 as the regular price beside it. The offer has no end date. The change planned for 7 January 2027 is taken out: a price changes only when the owner approves it.
-- No order, payment, subscription or customer record changes. Other purchases and the extra-workspaces add-on keep the service fee.
begin;
alter table public.wsm_plan_prices add column regular_kobo bigint,add constraint wsm_plan_prices_regular_check check(regular_kobo is null or regular_kobo>amount_kobo);
delete from public.wsm_plan_prices where code='lifetime_pro' and valid_from>'2026-01-01';
update public.wsm_plan_prices set amount_kobo=100000000,valid_until=null,regular_kobo=150000000 where code='lifetime_pro';
insert into public.com_settings(key,value) values('plan_fee','{"percent":0}');
-- One place decides the fee of an order: plans by their own setting, everything else by the general one.
create function public.wsm_plan_fee_percent(p_product text) returns numeric language sql stable security definer set search_path=pg_catalog,public as $$
 select case when exists(select 1 from public.wsm_plans where code=p_product and kind='core') then coalesce((select (value->>'percent')::numeric from public.com_settings where key='plan_fee'),0) else public.wsm_fee_percent() end $$;
revoke all on function public.wsm_plan_fee_percent(text) from public,anon,authenticated; grant execute on function public.wsm_plan_fee_percent(text) to service_role;
do $do$ declare d text; n text; begin
 d:=pg_get_functiondef('public.wsm_quote(uuid,text,timestamptz)'::regprocedure);
 n:=replace(d,$a$'feePercent',public.wsm_fee_percent(),'feeKobo',public.wsm_fee_kobo(charge),'totalKobo',charge+public.wsm_fee_kobo(charge)$a$,$a$'feePercent',public.wsm_plan_fee_percent(p_product),'feeKobo',public.wsm_fee_kobo(charge,public.wsm_plan_fee_percent(p_product)),'totalKobo',charge+public.wsm_fee_kobo(charge,public.wsm_plan_fee_percent(p_product))$a$);
 if n=d then raise exception 'wsm_quote is not the expected version'; end if; execute n;
 d:=pg_get_functiondef('public.wsm_order_fee()'::regprocedure); n:=replace(d,'else public.wsm_fee_percent() end','else public.wsm_plan_fee_percent(new.product_code) end');
 if n=d then raise exception 'wsm_order_fee is not the expected version'; end if; execute n; end $do$;
create or replace function public.wsm_catalog() returns jsonb language sql stable security definer set search_path=pg_catalog,public as $$
 select jsonb_agg(jsonb_build_object('code',p.code,'kind',p.kind,'tier',p.tier,'label',p.label,'period',p.period,'workspaces',p.workspaces,'amount_kobo',x.kobo,'regular_kobo',x.regular,'fee_percent',public.wsm_plan_fee_percent(p.code),'fee_kobo',public.wsm_fee_kobo(x.kobo,public.wsm_plan_fee_percent(p.code)),
  'next_price',(select jsonb_build_object('amount_kobo',n.amount_kobo,'from',n.valid_from) from public.wsm_plan_prices n where n.code=p.code and n.valid_from>now() order by n.valid_from limit 1)) order by p.kind,p.tier,p.code)
 from public.wsm_plans p left join lateral (select r.amount_kobo kobo,r.regular_kobo regular from public.wsm_plan_prices r where r.code=p.code and r.valid_from<=now() and (r.valid_until is null or r.valid_until>now()) order by r.valid_from desc limit 1) x on true where p.for_sale $$;
commit;
