-- WSM Pro 0.9.5: recoverable, idempotent Paystack entitlement activation.
-- Apply once in Supabase SQL Editor. Additive only; does not delete customer/payment data.

ALTER TABLE public.workspace_entitlements
  ADD COLUMN IF NOT EXISTS last_payment_reference text;

ALTER TABLE public.wsm_payment_transactions
  ADD COLUMN IF NOT EXISTS entitlement_activated_at timestamptz;

-- Existing successful transaction rows were committed by the previous atomic
-- activation function; mark them to prevent a repeated verification extending access twice.
UPDATE public.wsm_payment_transactions
SET entitlement_activated_at = COALESCE(paid_at, created_at)
WHERE payment_status='success' AND entitlement_activated_at IS NULL;

CREATE OR REPLACE FUNCTION public.activate_wsm_paystack_payment(
  p_user_id uuid,
  p_reference text,
  p_product_code text,
  p_amount_kobo bigint,
  p_currency text,
  p_paid_at timestamptz DEFAULT now()
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $function$
DECLARE
  inserted_count integer;
  activation_timestamp timestamptz;
  now_at timestamptz := now();
  paid_at_safe timestamptz := COALESCE(p_paid_at, now());
  current_expiry timestamptz;
  next_expiry timestamptz;
  prior_reference text;
  already_recorded boolean := false;
BEGIN
  IF p_user_id IS NULL OR p_reference IS NULL OR length(p_reference) < 5 THEN
    RAISE EXCEPTION 'Invalid verified payment details';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(p_user_id::text, 1));
  IF p_currency <> 'NGN' THEN RAISE EXCEPTION 'Unsupported payment currency'; END IF;

  IF (p_product_code='pro_monthly' AND p_amount_kobo<>800000) OR
     (p_product_code='pro_annual' AND p_amount_kobo<>2500000) OR
     (p_product_code='pro_lifetime' AND p_amount_kobo<>35000000) OR
     (p_product_code='workspace_monthly' AND p_amount_kobo<>250000) OR
     (p_product_code='workspace_annual' AND p_amount_kobo<>2500000) OR
     p_product_code NOT IN ('pro_monthly','pro_annual','pro_lifetime','workspace_monthly','workspace_annual') THEN
    RAISE EXCEPTION 'Payment product or amount does not match current WSM Pro pricing';
  END IF;

  INSERT INTO public.wsm_payment_transactions
    (reference,user_id,product_code,amount_kobo,currency,payment_status,paid_at)
  VALUES (p_reference,p_user_id,p_product_code,p_amount_kobo,p_currency,'success',paid_at_safe)
  ON CONFLICT (reference) DO NOTHING;
  GET DIAGNOSTICS inserted_count = ROW_COUNT;
  IF inserted_count=0 THEN
    SELECT true,entitlement_activated_at INTO already_recorded,activation_timestamp FROM public.wsm_payment_transactions
      WHERE reference=p_reference AND user_id=p_user_id AND product_code=p_product_code
        AND amount_kobo=p_amount_kobo AND currency=p_currency AND payment_status='success';
    IF NOT COALESCE(already_recorded,false) THEN
      RAISE EXCEPTION 'Payment reference has already been used for a different transaction';
    END IF;
    IF activation_timestamp IS NOT NULL THEN
      RETURN jsonb_build_object('activated',true,'already_processed',true,'product_code',p_product_code);
    END IF;
  END IF;

  IF p_product_code IN ('pro_monthly','pro_annual','pro_lifetime') THEN
    SELECT expires_at,last_payment_reference INTO current_expiry,prior_reference
      FROM public.wsm_billing_subscriptions WHERE user_id=p_user_id FOR UPDATE;
    IF prior_reference=p_reference THEN
      RETURN jsonb_build_object('activated',true,'already_processed',true,'product_code',p_product_code);
    END IF;
    IF p_product_code='pro_lifetime' THEN next_expiry:=NULL;
    ELSIF p_product_code='pro_monthly' THEN next_expiry:=GREATEST(COALESCE(current_expiry,paid_at_safe),paid_at_safe)+interval '1 month';
    ELSE next_expiry:=GREATEST(COALESCE(current_expiry,paid_at_safe),paid_at_safe)+interval '1 year'; END IF;
    INSERT INTO public.wsm_billing_subscriptions
      (user_id,plan_code,status,started_at,expires_at,last_payment_reference,amount_kobo,currency,updated_at)
    VALUES (p_user_id,p_product_code,'active',paid_at_safe,next_expiry,p_reference,p_amount_kobo,p_currency,now_at)
    ON CONFLICT (user_id) DO UPDATE SET plan_code=EXCLUDED.plan_code,status='active',
      started_at=EXCLUDED.started_at,expires_at=EXCLUDED.expires_at,
      last_payment_reference=EXCLUDED.last_payment_reference,amount_kobo=EXCLUDED.amount_kobo,
      currency=EXCLUDED.currency,updated_at=now_at;
  ELSE
    SELECT expires_at,last_payment_reference INTO current_expiry,prior_reference
      FROM public.workspace_entitlements WHERE user_id=p_user_id FOR UPDATE;
    IF prior_reference=p_reference THEN
      RETURN jsonb_build_object('activated',true,'already_processed',true,'product_code',p_product_code);
    END IF;
    IF p_product_code='workspace_monthly' THEN next_expiry:=GREATEST(COALESCE(current_expiry,paid_at_safe),paid_at_safe)+interval '1 month';
    ELSE next_expiry:=GREATEST(COALESCE(current_expiry,paid_at_safe),paid_at_safe)+interval '1 year'; END IF;
    INSERT INTO public.workspace_entitlements
      (user_id,plan_code,status,expires_at,last_payment_reference,updated_at)
    VALUES (p_user_id,p_product_code,'active',next_expiry,p_reference,now_at)
    ON CONFLICT (user_id) DO UPDATE SET plan_code=EXCLUDED.plan_code,status='active',
      expires_at=EXCLUDED.expires_at,last_payment_reference=EXCLUDED.last_payment_reference,updated_at=now_at;
  END IF;
  UPDATE public.wsm_payment_transactions SET entitlement_activated_at=now_at WHERE reference=p_reference AND user_id=p_user_id;
  RETURN jsonb_build_object('activated',true,'already_processed',false,'product_code',p_product_code,'expires_at',next_expiry);
END;
$function$;

REVOKE ALL ON FUNCTION public.activate_wsm_paystack_payment(uuid,text,text,bigint,text,timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.activate_wsm_paystack_payment(uuid,text,text,bigint,text,timestamptz) TO service_role;
