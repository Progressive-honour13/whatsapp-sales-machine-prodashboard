-- Takes back 20270104100000_approved_prices.sql. Orders, payments and subscriptions stay as they are.
begin;
do $do$ declare d text; n text; begin
 d:=pg_get_functiondef('public.wsm_quote(uuid,text,timestamptz)'::regprocedure);
 n:=replace(d,$a$'feePercent',public.wsm_plan_fee_percent(p_product),'feeKobo',public.wsm_fee_kobo(charge,public.wsm_plan_fee_percent(p_product)),'totalKobo',charge+public.wsm_fee_kobo(charge,public.wsm_plan_fee_percent(p_product))$a$,$a$'feePercent',public.wsm_fee_percent(),'feeKobo',public.wsm_fee_kobo(charge),'totalKobo',charge+public.wsm_fee_kobo(charge)$a$);
 if n=d then raise exception 'wsm_quote is not the expected version'; end if; execute n;
 d:=pg_get_functiondef('public.wsm_order_fee()'::regprocedure); n:=replace(d,'else public.wsm_plan_fee_percent(new.product_code) end','else public.wsm_fee_percent() end');
 if n=d then raise exception 'wsm_order_fee is not the expected version'; end if; execute n; end $do$;
create or replace function public.wsm_catalog() returns jsonb language sql stable security definer set search_path=pg_catalog,public as $$
 select jsonb_agg(jsonb_build_object('code',p.code,'kind',p.kind,'tier',p.tier,'label',p.label,'period',p.period,'workspaces',p.workspaces,'amount_kobo',public.wsm_price_at(p.code,now()),'fee_percent',public.wsm_fee_percent(),'fee_kobo',public.wsm_fee_kobo(public.wsm_price_at(p.code,now())),
  'next_price',(select jsonb_build_object('amount_kobo',n.amount_kobo,'from',n.valid_from) from public.wsm_plan_prices n where n.code=p.code and n.valid_from>now() order by n.valid_from limit 1)) order by p.kind,p.tier,p.code) from public.wsm_plans p where p.for_sale $$;
drop function public.wsm_plan_fee_percent(text);
delete from public.com_settings where key='plan_fee';
alter table public.wsm_plan_prices drop constraint wsm_plan_prices_regular_check,drop column regular_kobo;
update public.wsm_plan_prices set valid_until='2027-01-07 18:19:00+01' where code='lifetime_pro' and valid_from='2026-01-01';
insert into public.wsm_plan_prices(code,amount_kobo,valid_from,valid_until) values('lifetime_pro',150000000,'2027-01-07 18:19:00+01',null);
commit;
