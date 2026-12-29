-- The WSM Service Fee: a percentage on top of the price, shown before payment and written down with each order.
-- amount_kobo stays what it always was: the price after credit, on which plan time, refunds of access and commissions are worked out.
-- total_kobo is what the customer pays. Orders made before this step have no fee and do not change.
begin;
insert into public.com_settings(key,value) values('service_fee','{"percent":20}');
create function public.wsm_fee_percent() returns numeric language sql stable security definer set search_path=pg_catalog,public as $$ select coalesce((select (value->>'percent')::numeric from public.com_settings where key='service_fee'),0) $$;
-- Rounded to the nearest kobo, half up. Always on the price, never on a sum that already contains the fee.
create function public.wsm_fee_kobo(p_kobo bigint,p_percent numeric default null) returns bigint language sql stable security definer set search_path=pg_catalog,public as $$ select round(greatest(coalesce(p_kobo,0),0)*coalesce(p_percent,public.wsm_fee_percent())/100)::bigint $$;
alter table public.wsm_billing_orders add column fee_percent numeric(5,2) not null default 0 check(fee_percent between 0 and 50),add column fee_kobo bigint not null default 0 check(fee_kobo>=0),add column refunded_total_kobo bigint not null default 0 check(refunded_total_kobo>=0);
alter table public.wsm_billing_orders add column total_kobo bigint generated always as (amount_kobo+fee_kobo) stored;
update public.wsm_billing_orders set refunded_total_kobo=refunded_kobo where refunded_kobo>0;
-- One place adds the fee, for every kind of order, so it cannot be left out or added twice. Later nobody can change it.
create function public.wsm_order_fee() returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$ begin
 if tg_op='INSERT' then new.fee_percent:=case when current_setting('wsm.before_fee',true)='on' then 0 else public.wsm_fee_percent() end; new.fee_kobo:=public.wsm_fee_kobo(new.amount_kobo,new.fee_percent); return new; end if;
 if (new.price_kobo,new.credit_kobo,new.amount_kobo,new.fee_percent,new.fee_kobo,new.currency) is distinct from (old.price_kobo,old.credit_kobo,old.amount_kobo,old.fee_percent,old.fee_kobo,old.currency) then raise exception 'The price and fee of an order cannot be changed.'; end if; return new; end $$;
create trigger wsm_order_fee before insert or update on public.wsm_billing_orders for each row execute function public.wsm_order_fee();
alter table public.com_ledger drop constraint com_ledger_kind_check,add constraint com_ledger_kind_check check(kind in ('payment','refund','fee','fee_refund'));
create unique index com_ledger_fee_idx on public.com_ledger(order_id) where kind='fee';
create function public.wsm_book_refund(o public.wsm_billing_orders,n public.wsm_billing_orders) returns void language plpgsql security definer set search_path=pg_catalog,public as $$ declare back bigint:=n.refunded_total_kobo-o.refunded_total_kobo; price bigint:=n.refunded_kobo-o.refunded_kobo; begin
 if back<=0 or not exists(select 1 from public.com_ledger where order_id=o.id and kind='payment') then return; end if;
 if not exists(select 1 from public.com_ledger where order_id=o.id and kind='fee') then price:=back; end if;
 if price>0 then perform public.com_book(o.id,'refund',-price,null,o.live,now()); end if;
 if back>price then perform public.com_book(o.id,'fee_refund',price-back,null,o.live,now()); end if; end $$;
CREATE OR REPLACE FUNCTION public.wsm_quote(p_workspace uuid, p_product text, p_at timestamp with time zone DEFAULT now())
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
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
 return jsonb_build_object('ok',true,'productCode',p_product,'label',pl.label,'tier',pl.tier,'kind',kind,'currency','NGN','priceKobo',price,'creditKobo',credit,'chargeKobo',charge,'feePercent',public.wsm_fee_percent(),'feeKobo',public.wsm_fee_kobo(charge),'totalKobo',charge+public.wsm_fee_kobo(charge),'startsAt',begins,'endsAt',ends,'quotedAt',p_at,'sources',sources);
end $function$;
-- The credit for unused time shrinks every second. The order is therefore worked out for the moment of the quote (at most 30 minutes ago), and must equal the total on the customer's screen to the kobo.
DROP FUNCTION public.wsm_create_order(uuid,uuid,text,text);
CREATE FUNCTION public.wsm_create_order(p_workspace uuid, p_user uuid, p_product text, p_reference text, p_at timestamp with time zone DEFAULT now(), p_expected_kobo bigint DEFAULT NULL)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare q jsonb; pl public.wsm_plans; price bigint; o public.wsm_billing_orders; at timestamptz:=least(greatest(coalesce(p_at,now()),now()-interval '30 minutes'),now()); changed jsonb:=jsonb_build_object('ok',false,'code','PRICE_CHANGED','message','The price has changed since you opened this page. Please review it again.');
begin
 if not exists(select 1 from public.workspace_members where workspace_id=p_workspace and user_id=p_user and role in ('owner','admin')) then return jsonb_build_object('ok',false,'code','BILLING_ROLE_REQUIRED','message','Only a workspace owner or administrator can buy a plan.'); end if;
 perform pg_advisory_xact_lock(hashtextextended('wsm-billing:'||p_workspace::text,0));
 select * into pl from public.wsm_plans where code=p_product and for_sale;
 if not found then return jsonb_build_object('ok',false,'code','PRODUCT_NOT_AVAILABLE','message','This plan is not available.'); end if;
 if pl.kind='workspace' then price:=public.wsm_price_at(p_product,now()); if p_expected_kobo is not null and p_expected_kobo<>price+public.wsm_fee_kobo(price) then return changed; end if;
  insert into public.wsm_billing_orders(reference,workspace_id,user_id,product_code,price_kobo,amount_kobo) values(p_reference,p_workspace,p_user,p_product,price,price) returning * into o;
  q:=jsonb_build_object('ok',true,'productCode',p_product,'label',pl.label,'kind','addon','currency','NGN','priceKobo',price,'creditKobo',0,'chargeKobo',price);
 else q:=public.wsm_quote(p_workspace,p_product,at); if not (q->>'ok')::boolean then return q; end if;
  if p_expected_kobo is not null and (p_expected_kobo<>(q->>'totalKobo')::bigint or (q->>'priceKobo')::bigint is distinct from public.wsm_price_at(p_product,now())) then return changed; end if;
  insert into public.wsm_billing_orders(reference,workspace_id,user_id,product_code,price_kobo,credit_kobo,amount_kobo,credit_sources)
  values(p_reference,p_workspace,p_user,p_product,(q->>'priceKobo')::bigint,(q->>'creditKobo')::bigint,(q->>'chargeKobo')::bigint,q->'sources') returning * into o; end if;
 -- What was written down is what is charged.
 return (q-'sources')||jsonb_build_object('reference',o.reference,'orderId',o.id,'feePercent',o.fee_percent,'feeKobo',o.fee_kobo,'totalKobo',o.total_kobo);
end $function$;
REVOKE ALL ON FUNCTION public.wsm_create_order(uuid,uuid,text,text,timestamptz,bigint) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.wsm_create_order(uuid,uuid,text,text,timestamptz,bigint) TO service_role;
CREATE OR REPLACE FUNCTION public.com_order(p_user uuid, p_offer uuid, p_subject uuid, p_reference text, p_expected_kobo bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$ declare held jsonb; f public.com_offers; t jsonb; bad jsonb; o public.wsm_billing_orders; begin
 perform pg_advisory_xact_lock(hashtextextended('wsm-com:'||p_user::text,0)); select * into f from public.com_offers where id=p_offer for share;
 if f.id is null or f.status<>'active' or not public.com_line_open(f.line) or not exists(select 1 from auth.users where id=p_user) or (f.format='newsletter' and not coalesce((select (value->>'running')::boolean from public.com_settings where key='newsletter'),false)) then return jsonb_build_object('ok',false,'code','PRODUCT_NOT_AVAILABLE','message','This is not for sale at the moment.'); end if;
 if p_expected_kobo is distinct from f.amount_kobo+public.wsm_fee_kobo(f.amount_kobo) then return jsonb_build_object('ok',false,'code','PRICE_CHANGED','message','The price has changed since you opened this page. Please review it again.'); end if;
 if exists(select 1 from public.wsm_billing_orders where user_id=p_user and line<>'saas' and dispute_state='open') then return jsonb_build_object('ok',false,'code','PAYMENT_DISPUTED','message','One of your payments is disputed. New purchases reopen when it is settled.'); end if;
 t:=jsonb_build_object('title',f.title,'summary',f.summary,'duration_days',f.duration_days,'level',f.level,'format',f.format,'placement',f.placement,'slots',f.slots,'refund_days',f.refund_days,'refund_note',f.refund_note,'items',(select coalesce(jsonb_agg(jsonb_build_object('course_id',i.course_id,'product_id',i.product_id,'title',coalesce(c.title,p.title))),'[]') from public.com_offer_items i left join public.com_courses c on c.id=i.course_id left join public.com_products p on p.id=i.product_id where i.offer_id=f.id and coalesce(c.status,p.status)='published'),'seller',(select value from public.com_settings where key='seller'));
 if f.line in ('academy','product') and t->'items'='[]'::jsonb then return jsonb_build_object('ok',false,'code','PRODUCT_NOT_AVAILABLE','message','This is not for sale at the moment.'); end if;
 bad:=public.com_problem(p_user,f.line,f.id,t,p_subject,false); if bad is not null then return bad||jsonb_build_object('ok',false); end if;
 if f.line='advertising' then held:=public.com_reserve(p_user,f.id,p_subject); if not (held->>'ok')::boolean then return held; end if; end if;
 insert into public.wsm_billing_orders(reference,user_id,line,offer_id,subject_id,terms,price_kobo,amount_kobo) values(p_reference,p_user,f.line,f.id,p_subject,t,f.amount_kobo,f.amount_kobo) returning * into o;
 if f.line='advertising' then update public.com_ad_reservations set order_id=o.id where id=(held->>'id')::uuid; end if;
 return jsonb_build_object('ok',true,'reserved_until',held->'expires_at','orderId',o.id,'reference',o.reference,'label',f.title,'chargeKobo',o.amount_kobo,'feePercent',o.fee_percent,'feeKobo',o.fee_kobo,'totalKobo',o.total_kobo,'line',o.line); end $function$;
CREATE OR REPLACE FUNCTION public.com_shop()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$ select jsonb_build_object('fee_percent',public.wsm_fee_percent(),'lines',(select value from public.com_settings where key='lines'),'attribution_days',(select value->'attribution_days' from public.com_settings where key='affiliate'),'affiliate_open',(select coalesce((value->>'open')::boolean,false) from public.com_settings where key='affiliate'),
 'tiers',(select jsonb_agg(jsonb_build_object('code',code,'rank',rank,'title',title,'benefits',benefits,'exclusions',exclusions,'downloads_per_month',downloads_per_month,'reports_per_month',reports_per_month) order by rank) from public.com_tiers),
 'offers',(select coalesce(jsonb_agg(jsonb_build_object('id',f.id,'line',f.line,'code',f.code,'title',f.title,'summary',f.summary,'features',f.features,'amount_kobo',f.amount_kobo,'fee_kobo',public.wsm_fee_kobo(f.amount_kobo),'total_kobo',f.amount_kobo+public.wsm_fee_kobo(f.amount_kobo),'fee_percent',public.wsm_fee_percent(),'duration_days',f.duration_days,'level',f.level,'format',f.format,'placement',f.placement,'refund_days',f.refund_days,'refund_note',f.refund_note,'items',(select coalesce(jsonb_agg(jsonb_build_object('course_id',i.course_id,'product_id',i.product_id,'title',coalesce(c.title,p.title))),'[]') from public.com_offer_items i left join public.com_courses c on c.id=i.course_id left join public.com_products p on p.id=i.product_id where i.offer_id=f.id and coalesce(c.status,p.status)='published')) order by f.sort,f.amount_kobo),'[]') from public.com_offers f where f.status='active' and public.com_line_open(f.line) and (f.format is distinct from 'newsletter' or (select (value->>'running')::boolean from public.com_settings where key='newsletter'))),
 'courses',(select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'slug',c.slug,'title',c.title,'summary',c.summary,'description',c.description,'category',c.category,'author',c.author,'min_rank',c.min_rank,'updated_at',c.updated_at,'lessons',(select coalesce(jsonb_agg(jsonb_build_object('n',l.position,'title',l.title,'minutes',l.minutes,'preview',l.preview) order by l.position),'[]') from public.com_lessons l where l.course_id=c.id)) order by c.min_rank nulls last,c.title),'[]') from public.com_courses c where c.status='published'),
 'products',(select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'slug',p.slug,'kind',p.kind,'title',p.title,'summary',p.summary,'description',p.description,'category',p.category,'min_rank',p.min_rank,'tool_slug',p.tool_slug,'updated_at',p.updated_at,'file',(select jsonb_build_object('type',upper(regexp_replace(name,'^.*\.','')),'size',size) from public.com_files x where x.product_id=p.id)) order by p.title),'[]') from public.com_products p where p.status='published')) $function$;
CREATE OR REPLACE FUNCTION public.wsm_catalog()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
 select jsonb_agg(jsonb_build_object('code',p.code,'kind',p.kind,'tier',p.tier,'label',p.label,'period',p.period,'amount_kobo',public.wsm_price_at(p.code,now()),'fee_percent',public.wsm_fee_percent(),'fee_kobo',public.wsm_fee_kobo(public.wsm_price_at(p.code,now())),
  'next_price',(select jsonb_build_object('amount_kobo',n.amount_kobo,'from',n.valid_from) from public.wsm_plan_prices n where n.code=p.code and n.valid_from>now() order by n.valid_from limit 1)) order by p.kind,p.tier,p.code) from public.wsm_plans p where p.for_sale $function$;
CREATE OR REPLACE FUNCTION public.wsm_billing_overview(p_workspace uuid, p_user uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
 select jsonb_build_object('tier',public.wsm_workspace_tier(p_workspace),
  'current',(select jsonb_build_object('plan_code',s.product_code,'label',p.label,'tier',s.tier,'started_at',s.starts_at,'expires_at',s.ends_at,'lifetime',s.ends_at is null) from public.wsm_subscription_periods s join public.wsm_plans p on p.code=s.product_code where s.workspace_id=p_workspace and s.status='active' and s.starts_at<=now() and (s.ends_at is null or s.ends_at>now()) order by s.tier desc,s.ends_at desc nulls first limit 1),
  -- Back-to-back periods of the same tier read as one end date.
  'paid_until',(select max(ends_at) from public.wsm_subscription_periods where workspace_id=p_workspace and status='active' and tier=public.wsm_workspace_tier(p_workspace)),
  'scheduled',coalesce((select jsonb_agg(jsonb_build_object('label',p.label,'tier',s.tier,'starts_at',s.starts_at,'ends_at',s.ends_at) order by s.starts_at) from public.wsm_subscription_periods s join public.wsm_plans p on p.code=s.product_code where s.workspace_id=p_workspace and s.status='active' and s.starts_at>now()),'[]'),
  'disputed',exists(select 1 from public.wsm_subscription_periods where workspace_id=p_workspace and status='suspended'),
  'addon',(select jsonb_build_object('plan_code',plan_code,'expires_at',expires_at,'status',case when status='active' and (expires_at is null or expires_at>now()) then 'active' else 'expired' end) from public.workspace_entitlements where user_id=p_user),
  'orders',coalesce((select jsonb_agg(x order by x.created_at desc) from (select reference,product_code,price_kobo,credit_kobo,amount_kobo,fee_percent,fee_kobo,total_kobo,refunded_total_kobo refunded_kobo,invoice_no,currency,status,paid_at,created_at from public.wsm_billing_orders where workspace_id=p_workspace and status<>'pending' order by created_at desc limit 20) x),'[]')) $function$;
CREATE OR REPLACE FUNCTION public.com_library(p_user uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$ with r as (select public.com_rank(p_user) rank)
 select jsonb_build_object('rank',(select rank from r),'tier',(select jsonb_build_object('code',code,'title',title,'benefits',benefits,'downloads_per_month',downloads_per_month,'reports_per_month',reports_per_month) from public.com_tiers where rank=(select rank from r)),
 'used',jsonb_build_object('downloads',(select count(*) from public.com_downloads where user_id=p_user and what='file' and through='membership' and at>=date_trunc('month',now())),'reports',(select count(*) from public.com_downloads where user_id=p_user and what='report' and through='membership' and at>=date_trunc('month',now()))),
 'access',(select coalesce(jsonb_agg(jsonb_build_object('kind',g.kind,'level',g.level,'title',coalesce(c.title,p.title,b.name),'business_id',g.business_id,'starts_at',g.starts_at,'ends_at',g.ends_at,'live',public.com_live(g),'stopped',g.stopped_at is not null,'gift',g.order_id is null) order by g.starts_at),'[]') from public.com_grants g left join public.com_courses c on c.id=g.course_id left join public.com_products p on p.id=g.product_id left join public.site_businesses b on b.id=g.business_id where g.user_id=p_user and g.status='active' and (g.ends_at is null or g.ends_at>now())),
 'history',(select coalesce(jsonb_agg(x order by ended_at desc),'[]') from (select g.kind,g.level,coalesce(c.title,p.title,b.name) title,g.starts_at,coalesce(g.ends_at,g.stopped_at) ended_at,case when g.status<>'active' then 'stopped' else 'ended' end how from public.com_grants g left join public.com_courses c on c.id=g.course_id left join public.com_products p on p.id=g.product_id left join public.site_businesses b on b.id=g.business_id where g.user_id=p_user and (g.status<>'active' or g.ends_at<=now()) order by g.ends_at desc nulls last limit 50) x),
 'courses',(select coalesce(jsonb_agg(jsonb_build_object('slug',c.slug,'title',c.title,'summary',c.summary,'min_rank',c.min_rank,'open',public.com_owns(p_user,c.id,null) or c.status='published' and c.min_rank<=(select rank from r),'lessons',(select count(*) from public.com_lessons l where l.course_id=c.id),'done',(select count(*) from public.com_lessons l join public.com_progress d on d.lesson_id=l.id and d.user_id=p_user where l.course_id=c.id)) order by c.title),'[]') from public.com_courses c where c.status='published' or public.com_owns(p_user,c.id,null)),
 'products',(select coalesce(jsonb_agg(jsonb_build_object('slug',p.slug,'title',p.title,'kind',p.kind,'summary',p.summary,'tool_slug',p.tool_slug,'min_rank',p.min_rank,'open',public.com_owns(p_user,null,p.id) or p.status='published' and p.min_rank<=(select rank from r)) order by p.title),'[]') from public.com_products p where p.status='published' or public.com_owns(p_user,null,p.id)),
 'orders',(select coalesce(jsonb_agg(jsonb_build_object('reference',o.reference,'line',o.line,'title',coalesce(o.terms->>'title',pl.label),'price_kobo',o.price_kobo,'credit_kobo',o.credit_kobo,'amount_kobo',o.amount_kobo,'fee_percent',o.fee_percent,'fee_kobo',o.fee_kobo,'total_kobo',o.total_kobo,'refunded_kobo',o.refunded_total_kobo,'status',o.status,'live',o.live,'invoice_no',o.invoice_no,'paid_at',o.paid_at,'refund_days',o.terms->'refund_days','refund_requested_at',o.refund_requested_at) order by o.created_at desc),'[]') from (select * from public.wsm_billing_orders where user_id=p_user and status<>'pending' order by created_at desc limit 100) o left join public.wsm_plans pl on pl.code=o.product_code)) $function$;
CREATE OR REPLACE FUNCTION public.com_admin_list(p_section text, p_status text DEFAULT NULL::text, p_q text DEFAULT NULL::text, p_limit integer DEFAULT 50, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$ declare v text; total bigint; rows jsonb; w text:='true'; begin
 v:=case p_section when 'offers' then 'select f.*,(select coalesce(jsonb_agg(jsonb_build_object(''course_id'',course_id,''product_id'',product_id)),''[]'') from public.com_offer_items where offer_id=f.id) items,f.title||f.code words from public.com_offers f'
  when 'orders' then 'select o.id,o.reference,o.line,coalesce(o.terms->>''title'',p.label) title,o.amount_kobo,o.fee_percent,o.fee_kobo,o.total_kobo,o.price_kobo,o.credit_kobo,o.refunded_total_kobo refunded_kobo,o.status,o.live,o.invoice_no,o.review_reason,o.dispute_state,o.refund_requested_at,o.refund_reason,o.paid_at,o.created_at,o.reference||coalesce(o.invoice_no,'''')||coalesce(u.email,'''') words,u.email from public.wsm_billing_orders o left join public.wsm_plans p on p.code=o.product_code left join auth.users u on u.id=o.user_id'
  when 'courses' then 'select c.*,(select count(*) from public.com_lessons where course_id=c.id) lessons,c.title words from public.com_courses c' when 'products' then 'select p.*,(select jsonb_build_object(''name'',name,''size'',size) from public.com_files where product_id=p.id) file,p.title words from public.com_products p'
  when 'commissions' then 'select c.*,r.code,r.display_name,o.reference,coalesce(r.code,'''')||coalesce(r.display_name,'''')||o.reference words from public.com_commissions c join public.wsm_billing_orders o on o.id=c.order_id left join public.site_referrers r on r.user_id=c.affiliate_user_id'
  when 'affiliates' then 'select r.user_id id,r.user_id,r.code,r.display_name,r.promotion,r.status,r.approved_at,r.created_at,public.com_owed(r.user_id,true) owed_live,public.com_owed(r.user_id,false) owed_test,(select count(*) from public.site_signups where code=r.code and status=''counted'') joined,exists(select 1 from public.com_grants g where g.user_id=r.user_id and g.kind=''affiliate'' and public.com_live(g)) premium,r.code||coalesce(r.display_name,'''') words from public.site_referrers r where r.kind=''affiliate'''
  when 'rates' then 'select r.*,x.code,r.line status,r.line||coalesce(r.note,'''') words from public.com_rates r left join public.site_referrers x on x.user_id=r.affiliate_user_id' when 'payouts' then 'select p.*,r.code,r.display_name,p.live::text status,p.reference||coalesce(r.code,'''') words from public.com_payouts p left join public.site_referrers r on r.user_id=p.affiliate_user_id'
  when 'materials' then 'select m.*,m.title words from public.com_materials m' when 'advertisers' then 'select a.user_id id,a.*,a.business_name words from public.com_advertisers a' when 'profiles' then 'select p.business_id id,p.*,b.name,b.slug,b.name words from public.com_profiles p join public.site_businesses b on b.id=p.business_id'
  when 'access' then 'select g.*,u.email,coalesce(c.title,p.title,b.name) title,coalesce(u.email,'''') words from public.com_grants g left join auth.users u on u.id=g.user_id left join public.com_courses c on c.id=g.course_id left join public.com_products p on p.id=g.product_id left join public.site_businesses b on b.id=g.business_id' when 'partners' then 'select p.user_id id,p.*,u.email,b.name business,b.status listing_status,p.organisation||coalesce(u.email,'''') words from public.com_partner_applications p left join auth.users u on u.id=p.user_id left join public.site_businesses b on b.owner_user_id=p.user_id' when 'reservations' then 'select r.*,c.advertiser,c.title,f.title package,c.advertiser||c.title words from public.com_ad_reservations r join public.site_campaigns c on c.id=r.campaign_id join public.com_offers f on f.id=r.offer_id' when 'changes' then 'select c.id,c.what,c.row_key,c.old,c.new,c.changed_at created_at,c.what status,c.what||c.row_key words from public.com_changes c' end; if v is null then return null; end if;
 if nullif(p_status,'') is not null then w:=w||format(' and status=%L',p_status); end if; if nullif(btrim(p_q),'') is not null then w:=w||format(' and words ilike %L','%'||replace(replace(replace(btrim(left(p_q,100)),'\','\\'),'%','\%'),'_','\_')||'%'); end if;
 execute format('select count(*) from (%s) x where %s',v,w) into total; execute format('select coalesce(jsonb_agg(to_jsonb(y)-''words''),''[]'') from (select * from (%s) x where %s order by created_at desc limit %s offset %s) y',v,w,least(greatest(p_limit,1),200),greatest(p_offset,0)) into rows; return jsonb_build_object('total',total,'data',rows); end $function$;
CREATE OR REPLACE FUNCTION public.adm_list(p_section text, p_status text DEFAULT NULL::text, p_q text DEFAULT NULL::text, p_limit integer DEFAULT 50, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$ declare v text; total bigint; rows jsonb; w text:='true'; begin
 v:=case p_section
  when 'users' then 'select u.id,u.email,u.raw_user_meta_data->>''full_name'' name,u.created_at,u.last_sign_in_at,u.email_confirmed_at is not null verified,(select count(*) from public.workspace_members m where m.user_id=u.id) workspaces,public.com_rank(u.id) rank,exists(select 1 from public.site_bans b where b.user_id=u.id) stopped,case when u.email_confirmed_at is null then ''unverified'' when u.last_sign_in_at is null then ''never'' when u.last_sign_in_at>now()-interval ''30 days'' then ''active'' else ''quiet'' end status,coalesce(u.email,'''')||'' ''||coalesce(u.raw_user_meta_data->>''full_name'','''') words from auth.users u'
  when 'workspaces' then 'select w.id,w.name,w.business_type,w.country,w.currency,w.created_at,(select count(*) from public.workspace_members m where m.workspace_id=w.id) people,(select u.email from public.workspace_members m join auth.users u on u.id=m.user_id where m.workspace_id=w.id and m.role=''owner'' order by m.user_id limit 1) owner,public.wsm_workspace_tier(w.id)::text status,w.name words from public.workspaces w'
  when 'subscriptions' then 'select s.id,w.name workspace,coalesce(p.label,s.product_code) plan,s.starts_at,s.ends_at,o.reference,o.amount_kobo,o.fee_percent,o.fee_kobo,o.total_kobo,o.price_kobo,o.credit_kobo,o.live,s.created_at,case when s.status<>''active'' then s.status when s.ends_at<=now() then ''ended'' when s.starts_at>now() then ''waiting'' else ''active'' end status,w.name||'' ''||o.reference words from public.wsm_subscription_periods s join public.workspaces w on w.id=s.workspace_id join public.wsm_billing_orders o on o.id=s.order_id left join public.wsm_plans p on p.code=s.product_code'
  when 'transactions' then 'select l.id,l.kind,l.line,l.amount_kobo,o.price_kobo,o.credit_kobo,o.amount_kobo base_kobo,o.fee_percent,o.fee_kobo,o.total_kobo,o.status order_status,l.currency,l.live,l.at created_at,o.reference,o.invoice_no,coalesce(o.terms->>''title'',p.label) title,u.email,l.kind status,o.reference||'' ''||coalesce(o.invoice_no,'''')||'' ''||coalesce(u.email,'''') words from public.com_ledger l join public.wsm_billing_orders o on o.id=l.order_id left join public.wsm_plans p on p.code=o.product_code left join auth.users u on u.id=o.user_id'
  when 'refunds' then 'select o.id,o.reference,o.line,coalesce(o.terms->>''title'',p.label) title,o.amount_kobo,o.fee_percent,o.fee_kobo,o.total_kobo,o.price_kobo,o.credit_kobo,o.refunded_total_kobo refunded_kobo,o.live,o.refund_requested_at,o.refund_reason,u.email,coalesce(o.refund_requested_at,o.updated_at) created_at,case when o.refunded_kobo=0 then ''requested'' else o.status end status,o.reference||'' ''||coalesce(u.email,'''') words from public.wsm_billing_orders o left join public.wsm_plans p on p.code=o.product_code left join auth.users u on u.id=o.user_id where o.refund_requested_at is not null or o.refunded_kobo>0'
  when 'disputes' then 'select o.id,o.reference,o.line,coalesce(o.terms->>''title'',p.label) title,o.amount_kobo,o.fee_percent,o.fee_kobo,o.total_kobo,o.price_kobo,o.credit_kobo,o.refunded_total_kobo refunded_kobo,o.live,u.email,o.updated_at created_at,o.dispute_state status,o.reference||'' ''||coalesce(u.email,'''') words from public.wsm_billing_orders o left join public.wsm_plans p on p.code=o.product_code left join auth.users u on u.id=o.user_id where o.dispute_state is not null'
  when 'activity' then 'select a.id,a.action,a.entity_type,a.entity_id,a.created_at,u.email,a.action||'' ''||coalesce(u.email,'''') words,a.entity_type status from public.audit_events a left join auth.users u on u.id=a.actor_user_id where a.workspace_id is null'
  when 'sponsored' then 'select c.id,c.advertiser,c.title,c.starts_on,c.ends_on,c.created_at,c.paid_order_id is not null paid,a.title article,a.slug,case when a.id is null then ''not written'' else a.status end status,c.advertiser||'' ''||c.title words from public.site_campaigns c left join public.site_articles a on a.campaign_id=c.id where c.format=''article'''
  when 'featured' then 'select b.id,b.name,b.slug,b.city,b.country,b.created_at,b.featured by_hand,g.level,g.ends_at,case when g.id is not null then ''paid'' else ''chosen'' end status,b.name words from public.site_businesses b left join lateral (select g.* from public.com_grants g where public.com_live(g) and (g.business_id=b.id or (g.user_id=b.owner_user_id and g.kind=''membership'' and g.level=''partner'')) order by g.ends_at desc nulls first limit 1) g on true where b.featured or g.id is not null'
  when 'stories' then 'select id,title,slug,evidence,evidence_source,status,published_at,created_at,title words from public.site_articles where kind=''story'''
  when 'performance' then 'select c.id,c.title,c.advertiser,c.placement,c.format,c.starts_on,c.ends_on,c.status,c.billing,c.paid_order_id is not null paid,c.created_at,(select coalesce(sum(n),0) from public.site_counts where metric=''ad_view'' and key=c.id::text) views,(select coalesce(sum(n),0) from public.site_counts where metric=''ad_click'' and key=c.id::text) clicks,c.title||'' ''||c.advertiser words from public.site_campaigns c where c.status in (''approved'',''paused'',''ended'')'
  when 'referrals' then 'select r.user_id id,r.code,r.display_name,r.kind,r.status,r.created_at,(select coalesce(sum(n),0) from public.site_counts where metric=''referral_visit'' and key=r.code) visits,(select count(*) from public.site_signups s where s.code=r.code and s.status=''counted'') joined,(select count(*) from public.site_signups s where s.code=r.code and s.status in (''held'',''refused'')) doubtful,(select count(distinct o.user_id) from public.com_commissions c join public.wsm_billing_orders o on o.id=c.order_id where c.affiliate_user_id=r.user_id and c.status<>''reversed'') customers,(select coalesce(sum(c.amount_kobo),0) from public.com_commissions c where c.affiliate_user_id=r.user_id and c.live) live_kobo,r.code||'' ''||coalesce(r.display_name,'''') words from public.site_referrers r'
  end; if v is null then return null; end if;
 if nullif(p_status,'') is not null then w:=w||format(' and status=%L',p_status); end if; if nullif(btrim(p_q),'') is not null then w:=w||format(' and words ilike %L','%'||replace(replace(replace(btrim(left(p_q,100)),'\','\\'),'%','\%'),'_','\_')||'%'); end if;
 execute format('select count(*) from (%s) x where %s',v,w) into total; execute format('select coalesce(jsonb_agg(to_jsonb(y)-''words''),''[]'') from (select * from (%s) x where %s order by created_at desc,id limit %s offset %s) y',v,w,least(greatest(p_limit,1),200),greatest(p_offset,0)) into rows; return jsonb_build_object('total',total,'data',rows); end $function$;
CREATE OR REPLACE FUNCTION public.adm_overview()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$ with l as (select * from public.com_ledger where currency='NGN')
 select jsonb_build_object('users',(select jsonb_build_object('total',count(*),'new_30d',count(*) filter(where created_at>now()-interval '30 days'),'active_30d',count(*) filter(where last_sign_in_at>now()-interval '30 days'),'active_7d',count(*) filter(where last_sign_in_at>now()-interval '7 days'),'never',count(*) filter(where last_sign_in_at is null)) from auth.users),
 'workspaces',(select jsonb_build_object('total',count(*),'new_30d',count(*) filter(where created_at>now()-interval '30 days')) from public.workspaces),
 'subscriptions',(select coalesce(jsonb_agg(x),'[]') from (select s.product_code code,coalesce(p.label,s.product_code) label,o.live,count(*) n from public.wsm_subscription_periods s left join public.wsm_plans p on p.code=s.product_code join public.wsm_billing_orders o on o.id=s.order_id where s.status='active' and s.starts_at<=now() and (s.ends_at is null or s.ends_at>now()) group by 1,2,3 order by n desc) x),
 'memberships',(select coalesce(jsonb_agg(x),'[]') from (select level,count(distinct user_id) n from public.com_grants g where kind='membership' and public.com_live(g) group by 1) x),
 'money',(select coalesce(jsonb_agg(x),'[]') from (select line,live,coalesce(sum(amount_kobo) filter(where kind in ('payment','fee')),0) collected,coalesce(-sum(amount_kobo) filter(where kind in ('refund','fee_refund')),0) refunded,coalesce(sum(amount_kobo) filter(where kind in ('fee','fee_refund')),0) fees,sum(amount_kobo) net,coalesce(sum(amount_kobo) filter(where at>now()-interval '30 days'),0) net_30d,count(*) filter(where kind='payment') payments from l group by 1,2) x),
 'months',(select coalesce(jsonb_agg(x),'[]') from (select to_char(at at time zone 'Africa/Lagos','YYYY-MM') "month",live,sum(amount_kobo) net from l where at>date_trunc('month',now())-interval '11 months' group by 1,2 order by 1) x),
 'weeks',(select jsonb_agg(jsonb_build_object('week',to_char(g,'YYYY-MM-DD'),'users',(select count(*) from auth.users u where u.created_at>=g and u.created_at<g+interval '1 week'),'workspaces',(select count(*) from public.workspaces w where w.created_at>=g and w.created_at<g+interval '1 week')) order by g) from generate_series(date_trunc('week',now())-interval '11 weeks',date_trunc('week',now()),interval '1 week') g),
 'waiting',jsonb_build_object('partners',(select count(*) from public.com_partner_applications where status='pending'),'advertisers',(select count(*) from public.com_advertisers where status='pending'),'campaigns',(select count(*) from public.site_campaigns where status='submitted'),'listings',(select count(*) from public.site_businesses where status='pending'),'profiles',(select count(*) from public.com_profiles where status='pending'),'affiliates',(select count(*) from public.site_referrers where kind='affiliate' and status='pending'),'posts',(select count(*) from public.site_posts where status='pending')+(select count(*) from public.site_replies where status='pending'),'reports',(select count(*) from public.site_reports where status='new'),'enquiries',(select count(*) from public.site_enquiries where status='new'),'signups',(select count(*) from public.site_signups where status='held'),'refunds',(select count(*) from public.wsm_billing_orders where refund_requested_at is not null and status='paid'),'commissions',(select count(*) from public.com_commissions where status='pending' and due_at<=now())),
 'failed',(select jsonb_build_object('n',count(*),'kobo',coalesce(sum(total_kobo),0)) from public.wsm_billing_orders where status='pending' and created_at<now()-interval '1 day'),'review',(select count(*) from public.wsm_billing_orders where status='review'),'disputes',(select count(*) from public.wsm_billing_orders where dispute_state='open'),
 'advertisers_owe',(select jsonb_build_object('n',count(*),'kobo',coalesce(sum(f.amount_kobo),0)) from public.site_campaigns c join public.com_offers f on f.id=c.offer_id where c.billing='paid' and c.status='approved' and c.paid_order_id is null),
 'commissions',(select coalesce(jsonb_agg(x),'[]') from (select status,live,count(*) n,sum(amount_kobo) kobo from public.com_commissions group by 1,2) x),'payouts',(select coalesce(jsonb_agg(x),'[]') from (select live,count(*) n,sum(amount_kobo) kobo from public.com_payouts group by 1) x),
 'service',jsonb_build_object('ai_drafts_month',(select count(*) from public.wsm_ai_drafts where status='used' and month=date_trunc('month',now() at time zone 'utc')::date),'whatsapp_numbers',(select count(*) from public.wsm_whatsapp_channels where status='active'),'failed_messages_7d',(select count(*) from public.messages where delivery_status='failed' and created_at>now()-interval '7 days'))) $function$;
CREATE OR REPLACE FUNCTION public.adm_reconcile()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$ with x as (select o.reference,o.line,o.status,o.total_kobo-o.refunded_total_kobo expected,coalesce((select sum(amount_kobo) from public.com_ledger where order_id=o.id),0) booked from public.wsm_billing_orders o where o.status in ('paid','partly_refunded','refunded','disputed') and o.amount_kobo>0 and coalesce(o.review_reason,'')=''),
 c as (select c.id,c.amount_kobo expected,coalesce((select sum(amount_kobo) from public.com_commission_entries where commission_id=c.id),0) booked from public.com_commissions c)
 select jsonb_build_object('orders',(select count(*) from x),'orders_kobo',(select coalesce(sum(expected),0) from x),'book_kobo',(select coalesce(sum(booked),0) from x),'wrong',(select coalesce(jsonb_agg(x),'[]') from (select * from x where expected<>booked limit 50) x),'commissions',(select count(*) from c),'commissions_wrong',(select count(*) from c where expected<>booked)) $function$;
CREATE OR REPLACE FUNCTION public.com_revenue(p_from date, p_to date)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$ with l as (select l.*,coalesce(o.terms->>'title',pl.label) title from public.com_ledger l join public.wsm_billing_orders o on o.id=l.order_id left join public.wsm_plans pl on pl.code=o.product_code where l.currency='NGN' and (l.at at time zone 'Africa/Lagos')::date between p_from and p_to)
 select jsonb_build_object('from',p_from,'to',p_to,
 'lines',(select coalesce(jsonb_agg(x),'[]') from (select line,live,sum(amount_kobo) filter(where kind='payment') paid,-sum(amount_kobo) filter(where kind='refund') refunded,coalesce(sum(amount_kobo) filter(where kind in ('fee','fee_refund')),0) fees,sum(amount_kobo) net,count(*) filter(where kind='payment') n from l group by 1,2 order by 1,2) x),
 'products',(select coalesce(jsonb_agg(x),'[]') from (select line,title,live,sum(amount_kobo) net,count(*) filter(where kind='payment') n from l group by 1,2,3 order by net desc limit 50) x),
 'months',(select coalesce(jsonb_agg(x),'[]') from (select to_char(at at time zone 'Africa/Lagos','YYYY-MM') "month",live,sum(amount_kobo) net from l group by 1,2 order by 1,2) x),
 'other_currencies',(select count(*) from public.com_ledger where currency<>'NGN'),
 'review',(select jsonb_build_object('n',count(*),'kobo',coalesce(sum(total_kobo),0)) from public.wsm_billing_orders where status='review'),'disputed',(select jsonb_build_object('n',count(*),'kobo',coalesce(sum(total_kobo),0)) from public.wsm_billing_orders where dispute_state='open'),'refund_requests',(select count(*) from public.wsm_billing_orders where refund_requested_at is not null and status='paid'),
 'outstanding',jsonb_build_object('campaigns',(select jsonb_build_object('n',count(*),'kobo',coalesce(sum(f.amount_kobo),0)) from public.site_campaigns c join public.com_offers f on f.id=c.offer_id where c.billing='paid' and c.status='approved' and c.paid_order_id is null),'checkouts',(select jsonb_build_object('n',count(*),'kobo',coalesce(sum(total_kobo),0)) from public.wsm_billing_orders where status='pending' and created_at>now()-interval '3 days')),
 'projected',(select jsonb_build_object('n',count(*),'kobo',coalesce(sum(k),0)) from (select o.price_kobo k from public.wsm_subscription_periods s join public.wsm_billing_orders o on o.id=s.order_id where s.status='active' and s.ends_at between now() and now()+interval '30 days' and o.live union all select o.price_kobo from public.wsm_billing_orders o where o.live and exists(select 1 from public.com_grants g where g.order_id=o.id and g.status='active' and g.ends_at between now() and now()+interval '30 days')) x),
 'commissions',(select coalesce(jsonb_agg(x),'[]') from (select status,live,count(*) n,sum(amount_kobo) kobo from public.com_commissions group by 1,2 order by 1,2) x),'payouts',(select coalesce(jsonb_agg(x),'[]') from (select live,sum(amount_kobo) kobo from public.com_payouts where (created_at at time zone 'Africa/Lagos')::date between p_from and p_to group by 1) x)) $function$;
CREATE OR REPLACE FUNCTION public.wsm_platform_overview()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$ select jsonb_build_object('workspaces',(select count(*) from public.workspaces),'members',(select count(distinct user_id) from public.workspace_members),'new_workspaces_30d',(select count(*) from public.workspaces where created_at>now()-interval '30 days'),
 'plans',(select coalesce(jsonb_object_agg(t,n),'{}') from (select public.wsm_workspace_tier(id) t,count(*) n from public.workspaces group by 1) x),'ai_drafts_month',(select count(*) from public.wsm_ai_drafts where status='used' and month=date_trunc('month',now() at time zone 'utc')::date),
 'whatsapp_numbers',(select count(*) from public.wsm_whatsapp_channels where status='active'),'failed_messages_7d',(select count(*) from public.messages where delivery_status='failed' and created_at>now()-interval '7 days'),
 'review',(select coalesce(jsonb_agg(x),'[]') from (select reference,product_code,total_kobo amount_kobo,status,review_reason,dispute_state,created_at from public.wsm_billing_orders where status='review' or review_reason is not null or dispute_state='open' order by created_at desc limit 50) x)) $function$;
CREATE OR REPLACE FUNCTION public.wsm_dispute_plan_order(p_event_key text, p_reference text, p_action text, p_amount_kobo bigint DEFAULT NULL::bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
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
   if p_action='lost' then perform public.wsm_apply_refund(p_event_key||':refund',p_reference,coalesce(nullif(p_amount_kobo,0),o.total_kobo),true); end if;
   perform public.wsm_requeue(o.workspace_id);
  end if;
  insert into public.audit_events(workspace_id,action,entity_type,entity_id) values(o.workspace_id,'billing.dispute_'||p_action,'order',o.id::text); result:=jsonb_build_object('applied',true,'state',p_action); end if;
 update public.wsm_billing_events set outcome=result where event_key=p_event_key; return result;
end $function$;
CREATE OR REPLACE FUNCTION public.wsm_adopt_plan_payment(p_reference text, p_user uuid, p_product text, p_amount_kobo bigint, p_currency text, p_created timestamp with time zone, p_paid timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare w uuid; price bigint;
begin
 if exists(select 1 from public.wsm_billing_orders where reference=p_reference) then return public.wsm_activate_order(p_reference,p_amount_kobo,p_currency,p_paid); end if;
 price:=public.wsm_price_at(p_product,p_created); if price is null or price<>p_amount_kobo or p_currency<>'NGN' then return jsonb_build_object('activated',false,'code','PAYMENT_DETAILS_MISMATCH'); end if;
 select workspace_id into w from public.workspace_members where user_id=p_user and role='owner' order by created_at,workspace_id limit 1; if w is null then return jsonb_build_object('activated',false,'code','WORKSPACE_REQUIRED'); end if;
 perform set_config('wsm.before_fee','on',true); -- Bought before orders were written down, and so before the fee existed.
 insert into public.wsm_billing_orders(reference,workspace_id,user_id,product_code,price_kobo,amount_kobo,created_at) values(p_reference,w,p_user,p_product,price,price,p_created) on conflict(reference) do nothing; perform set_config('wsm.before_fee','off',true);
 return public.wsm_activate_order(p_reference,p_amount_kobo,p_currency,p_paid);
end $function$;
CREATE OR REPLACE FUNCTION public.wsm_activate_order(p_reference text, p_amount_kobo bigint, p_currency text, p_paid_at timestamp with time zone DEFAULT now(), p_live boolean DEFAULT NULL::boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$ declare o public.wsm_billing_orders; r jsonb; base bigint:=p_amount_kobo; begin
 select * into o from public.wsm_billing_orders where reference=p_reference;
 -- The customer must have paid the price and the fee, to the kobo. Anything else goes to a person, whichever part it happens to equal.
 if o.id is not null then base:=case when p_amount_kobo=o.total_kobo then o.amount_kobo else -1 end; end if;
 r:=case when o.id is null or o.line='saas' then public.wsm_activate_plan_order(p_reference,base,p_currency,p_paid_at) else public.com_activate(p_reference,base,p_currency,p_paid_at) end;
 if o.id is not null and not coalesce((r->>'already_processed')::boolean,false) and p_amount_kobo>0 then
  perform public.com_book(o.id,'payment',case when base=-1 then p_amount_kobo else base end,p_currency,coalesce(p_live,current_setting('wsm.live',true)='true',false),p_paid_at);
  if base<>-1 and o.fee_kobo>0 then perform public.com_book(o.id,'fee',o.fee_kobo,p_currency,coalesce(p_live,current_setting('wsm.live',true)='true',false),p_paid_at); end if;
  if (r->>'activated')::boolean then perform public.com_accrue(o.id); end if; end if; return r; end $function$;
CREATE OR REPLACE FUNCTION public.wsm_apply_refund(p_event_key text, p_reference text, p_amount_kobo bigint, p_from_dispute boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$ declare o public.wsm_billing_orders; r jsonb; n public.wsm_billing_orders; gross bigint; part bigint:=p_amount_kobo; begin
 select * into o from public.wsm_billing_orders where reference=p_reference for update;
 -- A refund is a sum of money the customer got back. The same share of the price and of the fee is taken out of it, and no new fee is charged.
 if o.id is not null and p_amount_kobo>0 and o.total_kobo>0 then
  gross:=least(o.total_kobo,case when p_from_dispute or coalesce(o.dispute_state,'')='lost' then greatest(o.refunded_total_kobo,p_amount_kobo) else o.refunded_total_kobo+p_amount_kobo end);
  part:=case when gross>=o.total_kobo then o.amount_kobo else floor(gross::numeric*o.amount_kobo/o.total_kobo)::bigint end; if not (p_from_dispute or coalesce(o.dispute_state,'')='lost') then part:=part-o.refunded_kobo; end if; end if;
 r:=case when o.id is null or o.line='saas' then public.wsm_refund_plan_order(p_event_key,p_reference,part,p_from_dispute) else public.com_refund(p_event_key,p_reference,part,p_from_dispute) end;
 if o.id is not null and (r->>'applied')::boolean and gross>o.refunded_total_kobo then update public.wsm_billing_orders set refunded_total_kobo=gross where id=o.id; end if;
 if o.id is not null then select * into n from public.wsm_billing_orders where id=o.id; perform public.wsm_book_refund(o,n); perform public.com_adjust(o.id); end if; return r; end $function$;
CREATE OR REPLACE FUNCTION public.wsm_apply_dispute(p_event_key text, p_reference text, p_action text, p_amount_kobo bigint DEFAULT NULL::bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$ declare o public.wsm_billing_orders; r jsonb; n public.wsm_billing_orders; gross bigint; part bigint:=p_amount_kobo; begin
 select * into o from public.wsm_billing_orders where reference=p_reference for update;
 if o.id is not null and o.line<>'saas' and p_action='lost' then gross:=least(o.total_kobo,greatest(o.refunded_total_kobo,coalesce(nullif(p_amount_kobo,0),o.total_kobo))); part:=case when gross>=o.total_kobo then o.amount_kobo else floor(gross::numeric*o.amount_kobo/o.total_kobo)::bigint end; end if;
 r:=case when o.id is null or o.line='saas' then public.wsm_dispute_plan_order(p_event_key,p_reference,p_action,p_amount_kobo) else public.com_dispute(p_event_key,p_reference,p_action,part) end;
 if o.id is not null then
  if o.line<>'saas' and (r->>'applied')::boolean and gross>o.refunded_total_kobo then update public.wsm_billing_orders set refunded_total_kobo=gross where id=o.id; select * into n from public.wsm_billing_orders where id=o.id; perform public.wsm_book_refund(o,n); end if;
  perform public.com_adjust(o.id); end if; return r; end $function$;
revoke all on function public.wsm_fee_percent(),public.wsm_fee_kobo(bigint,numeric),public.wsm_order_fee(),public.wsm_book_refund(public.wsm_billing_orders,public.wsm_billing_orders) from public,anon,authenticated;
grant execute on function public.wsm_fee_percent(),public.wsm_fee_kobo(bigint,numeric) to service_role;
commit;
