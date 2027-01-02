-- Takes back 20270106100000_lifetime_introductory_offers.sql. Orders, payments and subscriptions stay as they are.
begin;
delete from public.wsm_plan_prices where code='lifetime_pro' and valid_from>'2027-01-01';
update public.wsm_plan_prices set valid_until=null where code='lifetime_pro';
do $do$ declare d text; n text; begin
 d:=pg_get_functiondef('public.wsm_create_order(uuid,uuid,text,text,timestamptz,bigint)'::regprocedure);
 n:=replace(d,$a$else if pl.period='lifetime' then at:=now(); end if; q:=$a$,'else q:='); if n=d then raise exception 'wsm_create_order is not the expected version'; end if; execute n;
 d:=pg_get_functiondef('public.wsm_activate_plan_order(text,bigint,text,timestamptz)'::regprocedure);
 n:=replace(d,$a$if pl.period='lifetime' and public.wsm_price_at($a$,$a$if not fresh and pl.period='lifetime' and public.wsm_price_at($a$); if n=d then raise exception 'wsm_activate_plan_order is not the expected version'; end if; d:=n;
 n:=replace(d,$a$public.wsm_paid_subscriber(o.user_id,o.workspace_id,coalesce(p_paid_at,now())) and $a$,''); if n=d then raise exception 'wsm_activate_plan_order is not the expected version'; end if; execute n;
 d:=pg_get_functiondef('public.wsm_catalog()'::regprocedure);
 n:=replace(d,$a$'offer_ends_at',x.ends_at,'offer_from',x.starts_at,'server_now',clock_timestamp(),$a$,''); n:=replace(n,',r.valid_until ends_at,r.valid_from starts_at',''); if n=d then raise exception 'wsm_catalog is not the expected version'; end if; execute n; end $do$;
create or replace function public.wsm_lifetime_price(p_user uuid,p_workspace uuid) returns jsonb language sql stable security definer set search_path=pg_catalog,public as $$
 select jsonb_build_object('amount_kobo',k,'fee_kobo',public.wsm_fee_kobo(k,public.wsm_plan_fee_percent('lifetime_pro')),'buyer_class',case when public.wsm_paid_subscriber(p_user,p_workspace) then 'paid_subscriber' else 'no_paid_subscription' end) from (select public.wsm_price_for('lifetime_pro',p_user,p_workspace) k) x $$;
commit;
