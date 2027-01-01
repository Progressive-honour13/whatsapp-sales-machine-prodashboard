-- The owner's rule of 2 January 2027 for Lifetime PRO: 1,000,000 naira for everybody without a verified payment for a monthly or annual plan, 1,500,000 naira after such a payment. One payment, no end.
-- Only payments that Paystack confirmed and that opened a plan count. Pending, failed, abandoned and doubtful payments do not.
-- Unused days of a plan are no longer taken off the price of Lifetime PRO. The plan simply runs on beside it.
-- No existing order, payment or subscription changes. Other plans keep their prices and their rules.
begin;
alter table public.wsm_plan_prices add column subscriber_kobo bigint,add constraint wsm_plan_prices_subscriber_check check(subscriber_kobo is null or subscriber_kobo>=amount_kobo);
update public.wsm_plan_prices set subscriber_kobo=150000000,regular_kobo=null where code='lifetime_pro';
-- Why an order costs what it costs, written down with the order and never changed.
alter table public.wsm_billing_orders add column buyer_class text check(buyer_class in ('no_paid_subscription','paid_subscriber'));
-- The payer, or the business the plan is bought for. So neither a second account in the same business nor a deleted workspace hides a payment.
create function public.wsm_paid_subscriber(p_user uuid,p_workspace uuid,p_at timestamptz default now()) returns boolean language sql stable security definer set search_path=pg_catalog,public as $$
 select exists(select 1 from public.wsm_billing_orders o join public.wsm_plans p on p.code=o.product_code where p.kind='core' and p.period in ('month','year') and o.paid_at<=p_at and o.amount_kobo>0
  and (o.status in ('paid','partly_refunded','disputed') or o.status='refunded' and o.review_reason is null) and (o.user_id=p_user or o.workspace_id=p_workspace)) $$;
create function public.wsm_price_for(p_code text,p_user uuid,p_workspace uuid,p_at timestamptz default now()) returns bigint language sql stable security definer set search_path=pg_catalog,public as $$
 select case when r.subscriber_kobo is not null and public.wsm_paid_subscriber(p_user,p_workspace,p_at) then r.subscriber_kobo else r.amount_kobo end
 from public.wsm_plan_prices r where r.code=p_code and r.valid_from<=p_at and (r.valid_until is null or r.valid_until>p_at) order by r.valid_from desc limit 1 $$;
do $do$ declare d text; n text; begin
 -- The quote learns who asks.
 d:=pg_get_functiondef('public.wsm_quote(uuid,text,timestamptz)'::regprocedure); drop function public.wsm_quote(uuid,text,timestamptz);
 n:=replace(d,'p_at timestamp with time zone DEFAULT now())','p_at timestamp with time zone DEFAULT now(), p_user uuid DEFAULT NULL::uuid)');
 n:=replace(n,'price:=public.wsm_price_at(p_product,p_at);','price:=public.wsm_price_for(p_product,p_user,p_workspace,p_at);');
 n:=replace(n,$a$and (s.tier<pl.tier or pl.period='lifetime')) x$a$,$a$and s.tier<pl.tier and pl.period<>'lifetime') x$a$);
 if length(n)-length(d)<>length(', p_user uuid DEFAULT NULL::uuid')+length('price_for(p_product,p_user,p_workspace,p_at)')-length('price_at(p_product,p_at)')+length($a$and s.tier<pl.tier and pl.period<>'lifetime') x$a$)-length($a$and (s.tier<pl.tier or pl.period='lifetime')) x$a$) then raise exception 'wsm_quote is not the expected version'; end if; execute n;
 -- One buyer, one purchase at a time, in whatever workspace; the class and the price are kept with the order and in the audit log.
 d:=pg_get_functiondef('public.wsm_create_order(uuid,uuid,text,text,timestamptz,bigint)'::regprocedure);
 n:=replace(d,$a$ perform pg_advisory_xact_lock(hashtextextended('wsm-billing:'||p_workspace::text,0));$a$,$a$ perform pg_advisory_xact_lock(hashtextextended('wsm-buyer:'||p_user::text,0)); perform pg_advisory_xact_lock(hashtextextended('wsm-billing:'||p_workspace::text,0));$a$);
 if n=d then raise exception 'wsm_create_order is not the expected version (lock)'; end if; d:=n;
 n:=replace(d,'q:=public.wsm_quote(p_workspace,p_product,at);','q:=public.wsm_quote(p_workspace,p_product,at,p_user);'); if n=d then raise exception 'wsm_create_order is not the expected version (quote)'; end if; d:=n;
 n:=replace(d,'is distinct from public.wsm_price_at(p_product,now()))','is distinct from public.wsm_price_for(p_product,p_user,p_workspace,now()))'); if n=d then raise exception 'wsm_create_order is not the expected version (price)'; end if; d:=n;
 n:=replace(d,$a$q->'sources') returning * into o; end if;$a$,$a$q->'sources') returning * into o;
  if pl.period='lifetime' then
   update public.wsm_billing_orders set buyer_class=case when public.wsm_paid_subscriber(p_user,p_workspace,at) then 'paid_subscriber' else 'no_paid_subscription' end where id=o.id returning * into o;
   insert into public.audit_events(workspace_id,actor_user_id,action,entity_type,entity_id,metadata) values(p_workspace,p_user,'billing.lifetime_checkout','order',o.id::text,jsonb_build_object('buyer_class',o.buyer_class,'price_kobo',o.price_kobo,'total_kobo',o.total_kobo)); end if; end if;$a$);
 if n=d then raise exception 'wsm_create_order is not the expected version (order)'; end if; execute n;
 -- A checkout opened at the lower price does not count once a plan was paid for. The money goes to a person, who returns it.
 d:=pg_get_functiondef('public.wsm_activate_plan_order(text,bigint,text,timestamptz)'::regprocedure);
 n:=replace(d,$a$ perform pg_advisory_xact_lock(hashtextextended('wsm-billing:'||coalesce(o.workspace_id,o.id)::text,0));$a$,$a$ perform pg_advisory_xact_lock(hashtextextended('wsm-buyer:'||coalesce(o.user_id,o.id)::text,0)); perform pg_advisory_xact_lock(hashtextextended('wsm-billing:'||coalesce(o.workspace_id,o.id)::text,0));$a$);
 if n=d then raise exception 'wsm_activate_plan_order is not the expected version (lock)'; end if; d:=n;
 n:=replace(d,$a$and ends_at>now() and (tier<pl.tier or pl.period='lifetime') for update loop$a$,$a$and ends_at>now() and tier<pl.tier and pl.period<>'lifetime' for update loop$a$); if n=d then raise exception 'wsm_activate_plan_order is not the expected version (credit)'; end if; d:=n;
 n:=replace(d,$a$then reason:='the checkout was paid after its offer ended'; end if;$a$,$a$then reason:='the checkout was paid after its offer ended'; end if;
  if pl.period='lifetime' and public.wsm_price_for(o.product_code,o.user_id,o.workspace_id,coalesce(p_paid_at,now()))>o.price_kobo then reason:='a plan was paid for after this Lifetime PRO checkout was opened'; end if;$a$); if n=d then raise exception 'wsm_activate_plan_order is not the expected version (price)'; end if; d:=n;
 n:=replace(d,$a$set status='review',review_reason=reason,paid_at=p_paid_at,updated_at=now() where id=o.id;$a$,$a$set status='review',review_reason=reason,paid_at=p_paid_at,updated_at=now() where id=o.id;
  insert into public.audit_events(workspace_id,action,entity_type,entity_id,metadata) values(o.workspace_id,'billing.review','order',o.id::text,jsonb_build_object('product',o.product_code,'amount_kobo',p_amount_kobo,'price_kobo',o.price_kobo,'reason',reason));$a$); if n=d then raise exception 'wsm_activate_plan_order is not the expected version (review)'; end if; execute n;
end $do$;
-- The public price list shows the price without a paid plan. This one answers for one person, and is asked by the server only.
create or replace function public.wsm_catalog() returns jsonb language sql stable security definer set search_path=pg_catalog,public as $$
 select jsonb_agg(jsonb_build_object('code',p.code,'kind',p.kind,'tier',p.tier,'label',p.label,'period',p.period,'workspaces',p.workspaces,'amount_kobo',x.kobo,'subscriber_kobo',x.subscriber,'fee_percent',public.wsm_plan_fee_percent(p.code),'fee_kobo',public.wsm_fee_kobo(x.kobo,public.wsm_plan_fee_percent(p.code)),
  'next_price',(select jsonb_build_object('amount_kobo',n.amount_kobo,'from',n.valid_from) from public.wsm_plan_prices n where n.code=p.code and n.valid_from>now() order by n.valid_from limit 1)) order by p.kind,p.tier,p.code)
 from public.wsm_plans p left join lateral (select r.amount_kobo kobo,r.subscriber_kobo subscriber from public.wsm_plan_prices r where r.code=p.code and r.valid_from<=now() and (r.valid_until is null or r.valid_until>now()) order by r.valid_from desc limit 1) x on true where p.for_sale $$;
create function public.wsm_lifetime_price(p_user uuid,p_workspace uuid) returns jsonb language sql stable security definer set search_path=pg_catalog,public as $$
 select jsonb_build_object('amount_kobo',k,'fee_kobo',public.wsm_fee_kobo(k,public.wsm_plan_fee_percent('lifetime_pro')),'buyer_class',case when public.wsm_paid_subscriber(p_user,p_workspace) then 'paid_subscriber' else 'no_paid_subscription' end) from (select public.wsm_price_for('lifetime_pro',p_user,p_workspace) k) x $$;
revoke all on function public.wsm_paid_subscriber(uuid,uuid,timestamptz),public.wsm_price_for(text,uuid,uuid,timestamptz),public.wsm_quote(uuid,text,timestamptz,uuid),public.wsm_lifetime_price(uuid,uuid) from public,anon,authenticated;
grant execute on function public.wsm_paid_subscriber(uuid,uuid,timestamptz),public.wsm_price_for(text,uuid,uuid,timestamptz),public.wsm_quote(uuid,text,timestamptz,uuid),public.wsm_lifetime_price(uuid,uuid) to service_role;
commit;
