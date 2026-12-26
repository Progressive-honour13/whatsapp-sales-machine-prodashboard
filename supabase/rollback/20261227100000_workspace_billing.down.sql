-- Undoes step 1. Run only after steps 3 and 2 are undone. It refuses to run once any payment is recorded.
begin;
do $$ begin if exists(select 1 from public.wsm_billing_orders where status<>'pending') then raise exception 'Payments are recorded. Restore from backup or fix forward instead.'; end if; end $$;
do $$ declare f record; begin for f in select p.oid::regprocedure s from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('wsm_price_at','wsm_period_length','wsm_workspace_tier','wsm_unused_kobo','wsm_quote','wsm_create_order','wsm_activate_order','wsm_take_back','wsm_requeue','wsm_apply_refund','wsm_apply_dispute','wsm_adopt_legacy_payment','wsm_billing_overview','wsm_catalog') loop execute format('drop function %s',f.s); end loop; end $$;
drop table public.wsm_billing_events,public.wsm_subscription_periods,public.wsm_billing_orders,public.wsm_plan_prices,public.wsm_plans;
create or replace function public.set_workspace_id_from_membership() returns trigger language plpgsql security definer set search_path=public,auth
as $$ BEGIN IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 IF NEW.workspace_id IS NULL THEN RAISE EXCEPTION 'Please select a workspace before creating this record.'; END IF;
 IF NOT EXISTS ( SELECT 1 FROM public.workspace_members wm WHERE wm.workspace_id = NEW.workspace_id AND wm.user_id = auth.uid() ) THEN RAISE EXCEPTION 'You do not have access to the selected workspace.'; END IF;
 RETURN NEW; END; $$;
CREATE FUNCTION public.activate_wsm_paystack_payment(p_user_id uuid, p_reference text, p_product_code text, p_amount_kobo bigint, p_currency text, p_paid_at timestamptz DEFAULT now()) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth AS $function$
DECLARE inserted_count integer; now_at timestamptz := now(); current_expiry timestamptz; next_expiry timestamptz;
BEGIN
 IF p_user_id IS NULL OR p_reference IS NULL OR length(p_reference)<5 THEN RAISE EXCEPTION 'Invalid verified payment details'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(p_user_id::text,1));
 IF p_currency<>'NGN' THEN RAISE EXCEPTION 'Unsupported payment currency'; END IF;
 IF p_product_code NOT IN ('pro_monthly','pro_annual','pro_lifetime','lifetime_pro','basic_monthly','growth_monthly','business_monthly','enterprise_monthly','basic_annual','growth_annual','business_annual','enterprise_annual','workspace_monthly','workspace_annual') THEN RAISE EXCEPTION 'Unsupported billing product'; END IF;
 INSERT INTO public.wsm_payment_transactions(reference,user_id,product_code,amount_kobo,currency,payment_status,paid_at)
 VALUES(p_reference,p_user_id,p_product_code,p_amount_kobo,p_currency,'success',COALESCE(p_paid_at,now_at)) ON CONFLICT(reference) DO NOTHING;
 GET DIAGNOSTICS inserted_count=ROW_COUNT;
 IF inserted_count=0 THEN
  IF EXISTS(SELECT 1 FROM public.wsm_payment_transactions WHERE reference=p_reference AND user_id=p_user_id AND product_code=p_product_code AND amount_kobo=p_amount_kobo AND currency=p_currency) THEN RETURN jsonb_build_object('activated',true,'already_processed',true,'product_code',p_product_code); END IF;
  RAISE EXCEPTION 'Payment reference has already been used for a different transaction';
 END IF;
 IF p_product_code IN ('pro_monthly','pro_annual','pro_lifetime','lifetime_pro','basic_monthly','growth_monthly','business_monthly','enterprise_monthly','basic_annual','growth_annual','business_annual','enterprise_annual') THEN
  SELECT expires_at INTO current_expiry FROM public.wsm_billing_subscriptions WHERE user_id=p_user_id FOR UPDATE;
  IF p_product_code IN ('pro_lifetime','lifetime_pro') THEN next_expiry:=NULL;
  ELSIF p_product_code IN ('pro_monthly','basic_monthly','growth_monthly','business_monthly','enterprise_monthly') THEN next_expiry:=GREATEST(COALESCE(current_expiry,now_at),now_at)+interval '1 month';
  ELSE next_expiry:=GREATEST(COALESCE(current_expiry,now_at),now_at)+interval '1 year'; END IF;
  INSERT INTO public.wsm_billing_subscriptions(user_id,plan_code,status,started_at,expires_at,last_payment_reference,amount_kobo,currency,updated_at)
  VALUES(p_user_id,p_product_code,'active',now_at,next_expiry,p_reference,p_amount_kobo,p_currency,now_at)
  ON CONFLICT(user_id) DO UPDATE SET plan_code=EXCLUDED.plan_code,status='active',started_at=EXCLUDED.started_at,expires_at=EXCLUDED.expires_at,last_payment_reference=EXCLUDED.last_payment_reference,amount_kobo=EXCLUDED.amount_kobo,currency=EXCLUDED.currency,updated_at=now_at;
 ELSE
  SELECT expires_at INTO current_expiry FROM public.workspace_entitlements WHERE user_id=p_user_id FOR UPDATE;
  IF p_product_code='workspace_monthly' THEN next_expiry:=GREATEST(COALESCE(current_expiry,now_at),now_at)+interval '1 month'; ELSE next_expiry:=GREATEST(COALESCE(current_expiry,now_at),now_at)+interval '1 year'; END IF;
  INSERT INTO public.workspace_entitlements(user_id,plan_code,status,expires_at,updated_at) VALUES(p_user_id,p_product_code,'active',next_expiry,now_at)
  ON CONFLICT(user_id) DO UPDATE SET plan_code=EXCLUDED.plan_code,status='active',expires_at=EXCLUDED.expires_at,updated_at=now_at;
 END IF;
 RETURN jsonb_build_object('activated',true,'already_processed',false,'product_code',p_product_code,'expires_at',next_expiry);
END; $function$;
revoke all on function public.activate_wsm_paystack_payment(uuid,text,text,bigint,text,timestamptz) from public,anon,authenticated;
grant execute on function public.activate_wsm_paystack_payment(uuid,text,text,bigint,text,timestamptz) to service_role;
commit;
