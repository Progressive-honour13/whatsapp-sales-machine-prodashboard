-- The owner's schedule of 2 January 2027 for Lifetime PRO, for customers without a verified payment for a monthly or annual plan:
--   1,000,000 naira until 7 January 2027, 18:19 in Nigeria; 1,200,000 from that moment until 7 March 2027, 18:19; then 1,500,000, the regular price, with no end.
-- After a verified payment for a plan it is 1,500,000 at all times, as since step 22. Monthly and annual prices do not change. No order, payment or subscription changes.
-- What counts is the moment at which Paystack took the payment. Before the end of an offer: it counts, also when the notice comes later. At the end or after: a checkout opened at the lower price opens nothing, and a person returns the money.
begin;
do $do$ begin if (select count(*) from public.wsm_plan_prices where code='lifetime_pro')<>1 or not exists(select 1 from public.wsm_plan_prices where code='lifetime_pro' and amount_kobo=100000000 and subscriber_kobo=150000000 and valid_until is null and valid_from<'2027-01-01') then raise exception 'the Lifetime PRO price is not the one of step 22'; end if; end $do$;
update public.wsm_plan_prices set valid_until='2027-01-07 18:19:00+01' where code='lifetime_pro';
insert into public.wsm_plan_prices(code,amount_kobo,subscriber_kobo,valid_from,valid_until) values
 ('lifetime_pro',120000000,150000000,'2027-01-07 18:19:00+01','2027-03-07 18:19:00+01'),('lifetime_pro',150000000,150000000,'2027-03-07 18:19:00+01',null);
do $do$ declare d text; n text; begin
 -- The price of Lifetime PRO is always the one of this moment, never the one of a page opened earlier.
 d:=pg_get_functiondef('public.wsm_create_order(uuid,uuid,text,text,timestamptz,bigint)'::regprocedure);
 n:=replace(d,'else q:=public.wsm_quote(p_workspace,p_product,at,p_user);',$a$else if pl.period='lifetime' then at:=now(); end if; q:=public.wsm_quote(p_workspace,p_product,at,p_user);$a$);
 if n=d then raise exception 'wsm_create_order is not the expected version'; end if; execute n;
 -- The day of grace for an old checkout is gone. Two reasons, two texts: the offer ended, or a plan was paid for.
 d:=pg_get_functiondef('public.wsm_activate_plan_order(text,bigint,text,timestamptz)'::regprocedure);
 n:=replace(d,$a$if not fresh and pl.period='lifetime' and public.wsm_price_at($a$,$a$if pl.period='lifetime' and public.wsm_price_at($a$); if n=d then raise exception 'wsm_activate_plan_order is not the expected version (offer)'; end if; d:=n;
 n:=replace(d,$a$if pl.period='lifetime' and public.wsm_price_for(o.product_code$a$,$a$if pl.period='lifetime' and public.wsm_paid_subscriber(o.user_id,o.workspace_id,coalesce(p_paid_at,now())) and public.wsm_price_for(o.product_code$a$); if n=d then raise exception 'wsm_activate_plan_order is not the expected version (plan)'; end if; execute n;
end $do$;
-- The price list says when the present offer ends. The clock of the database travels with it, so that no page has to trust the clock of a phone.
do $do$ declare d text; n text; begin d:=pg_get_functiondef('public.wsm_catalog()'::regprocedure);
 n:=replace(d,$a$'subscriber_kobo',x.subscriber,$a$,$a$'subscriber_kobo',x.subscriber,'offer_ends_at',x.ends_at,'offer_from',x.starts_at,'server_now',clock_timestamp(),$a$); n:=replace(n,'r.subscriber_kobo subscriber from','r.subscriber_kobo subscriber,r.valid_until ends_at,r.valid_from starts_at from');
 if length(n)-length(d)<>length($a$'offer_ends_at',x.ends_at,'offer_from',x.starts_at,'server_now',clock_timestamp(),$a$)+length(',r.valid_until ends_at,r.valid_from starts_at') then raise exception 'wsm_catalog is not the expected version'; end if; execute n; end $do$;
create or replace function public.wsm_lifetime_price(p_user uuid,p_workspace uuid) returns jsonb language sql stable security definer set search_path=pg_catalog,public as $$
 select jsonb_build_object('amount_kobo',case when s then r.subscriber_kobo else r.amount_kobo end,'fee_kobo',public.wsm_fee_kobo(case when s then r.subscriber_kobo else r.amount_kobo end,public.wsm_plan_fee_percent('lifetime_pro')),'buyer_class',case when s then 'paid_subscriber' else 'no_paid_subscription' end,
  'subscriber_kobo',r.subscriber_kobo,'server_now',clock_timestamp(),'offer_from',case when not s then r.valid_from end,'offer_ends_at',case when not s then r.valid_until end,
  'next_price',case when not s then (select jsonb_build_object('amount_kobo',n.amount_kobo,'from',n.valid_from) from public.wsm_plan_prices n where n.code=r.code and n.valid_from=r.valid_until) end)
 from public.wsm_plan_prices r,(select public.wsm_paid_subscriber(p_user,p_workspace) s) c where r.code='lifetime_pro' and r.valid_from<=now() and (r.valid_until is null or r.valid_until>now()) order by r.valid_from desc limit 1 $$;
commit;
