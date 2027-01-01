-- Takes back 20270105100000_lifetime_price_by_payment_history.sql. Orders, payments and subscriptions stay as they are.
begin;
do $do$ declare d text; n text; begin
 d:=pg_get_functiondef('public.wsm_quote(uuid,text,timestamptz,uuid)'::regprocedure); drop function public.wsm_quote(uuid,text,timestamptz,uuid);
 n:=replace(d,', p_user uuid DEFAULT NULL::uuid)',')'); n:=replace(n,'price:=public.wsm_price_for(p_product,p_user,p_workspace,p_at);','price:=public.wsm_price_at(p_product,p_at);');
 n:=replace(n,$a$and s.tier<pl.tier and pl.period<>'lifetime') x$a$,$a$and (s.tier<pl.tier or pl.period='lifetime')) x$a$); if n=d then raise exception 'wsm_quote is not the expected version'; end if; execute n;
 d:=pg_get_functiondef('public.wsm_create_order(uuid,uuid,text,text,timestamptz,bigint)'::regprocedure);
 n:=replace(d,$a$perform pg_advisory_xact_lock(hashtextextended('wsm-buyer:'||p_user::text,0)); $a$,''); n:=replace(n,'q:=public.wsm_quote(p_workspace,p_product,at,p_user);','q:=public.wsm_quote(p_workspace,p_product,at);');
 n:=replace(n,'public.wsm_price_for(p_product,p_user,p_workspace,now()))','public.wsm_price_at(p_product,now()))');
 n:=regexp_replace(n,$a$returning \* into o;\s+if pl\.period='lifetime' then\s+update public\.wsm_billing_orders set buyer_class.*?end if; end if;$a$,'returning * into o; end if;'); if n=d or n like '%buyer_class%' then raise exception 'wsm_create_order is not the expected version'; end if; execute n;
 d:=pg_get_functiondef('public.wsm_activate_plan_order(text,bigint,text,timestamptz)'::regprocedure);
 n:=replace(d,$a$perform pg_advisory_xact_lock(hashtextextended('wsm-buyer:'||coalesce(o.user_id,o.id)::text,0)); $a$,''); n:=replace(n,$a$and tier<pl.tier and pl.period<>'lifetime' for update loop$a$,$a$and (tier<pl.tier or pl.period='lifetime') for update loop$a$);
 n:=regexp_replace(n,$a$\s+if pl\.period='lifetime' and public\.wsm_price_for\([^;]*?\)>o\.price_kobo then reason:='a plan was paid for after this Lifetime PRO checkout was opened'; end if;$a$,''); n:=regexp_replace(n,$a$\s+insert into public\.audit_events\(workspace_id,action,entity_type,entity_id,metadata\) values\(o\.workspace_id,'billing\.review'[^;]*;$a$,'');
 if n=d or n like '%wsm_price_for%' or n like '%billing.review%' then raise exception 'wsm_activate_plan_order is not the expected version'; end if; execute n; end $do$;
update public.wsm_plan_prices set regular_kobo=150000000 where code='lifetime_pro';
create or replace function public.wsm_catalog() returns jsonb language sql stable security definer set search_path=pg_catalog,public as $$
 select jsonb_agg(jsonb_build_object('code',p.code,'kind',p.kind,'tier',p.tier,'label',p.label,'period',p.period,'workspaces',p.workspaces,'amount_kobo',x.kobo,'regular_kobo',x.regular,'fee_percent',public.wsm_plan_fee_percent(p.code),'fee_kobo',public.wsm_fee_kobo(x.kobo,public.wsm_plan_fee_percent(p.code)),
  'next_price',(select jsonb_build_object('amount_kobo',n.amount_kobo,'from',n.valid_from) from public.wsm_plan_prices n where n.code=p.code and n.valid_from>now() order by n.valid_from limit 1)) order by p.kind,p.tier,p.code)
 from public.wsm_plans p left join lateral (select r.amount_kobo kobo,r.regular_kobo regular from public.wsm_plan_prices r where r.code=p.code and r.valid_from<=now() and (r.valid_until is null or r.valid_until>now()) order by r.valid_from desc limit 1) x on true where p.for_sale $$;
drop function public.wsm_lifetime_price(uuid,uuid),public.wsm_price_for(text,uuid,uuid,timestamptz),public.wsm_paid_subscriber(uuid,uuid,timestamptz);
alter table public.wsm_billing_orders drop column buyer_class;
alter table public.wsm_plan_prices drop constraint wsm_plan_prices_subscriber_check,drop column subscriber_kobo;
revoke all on function public.wsm_quote(uuid,text,timestamptz) from public,anon,authenticated; grant execute on function public.wsm_quote(uuid,text,timestamptz) to service_role;
commit;
