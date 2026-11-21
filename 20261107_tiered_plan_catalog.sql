-- WSM Pro 0.9.18: accept the tiered Monthly PRO and Annual PRO products.
-- Safe additive replacement: existing subscription/payment tables and old plan codes are retained.

-- WSM Pro 0.9.2: secure Paystack billing and entitlement activation.
-- Run in Supabase SQL Editor. The backend must use SUPABASE_SERVICE_ROLE_KEY.

CREATE TABLE IF NOT EXISTS public.wsm_billing_subscriptions (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_code text NOT NULL,
  status text NOT NULL CHECK (status IN ('active','expired','cancelled')),
  started_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz,
  last_payment_reference text NOT NULL,
  amount_kobo bigint NOT NULL CHECK (amount_kobo > 0),
  currency text NOT NULL DEFAULT 'NGN',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.wsm_payment_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_code text NOT NULL,
  amount_kobo bigint NOT NULL CHECK (amount_kobo > 0),
  currency text NOT NULL DEFAULT 'NGN',
  payment_status text NOT NULL CHECK (payment_status IN ('success')),
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.wsm_billing_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wsm_payment_transactions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.wsm_billing_subscriptions FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.wsm_payment_transactions FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.wsm_billing_subscriptions TO service_role;
GRANT ALL ON public.wsm_payment_transactions TO service_role;
GRANT ALL ON public.workspace_entitlements TO service_role;

-- The service-role backend calls this only after independently verifying a Paystack transaction.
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
  now_at timestamptz := now();
  current_expiry timestamptz;
  next_expiry timestamptz;
BEGIN
  IF p_user_id IS NULL OR p_reference IS NULL OR length(p_reference) < 5 THEN
    RAISE EXCEPTION 'Invalid verified payment details';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(p_user_id::text, 1));

  IF p_currency <> 'NGN' THEN
    RAISE EXCEPTION 'Unsupported payment currency';
  END IF;
  IF p_product_code NOT IN ('pro_monthly','pro_annual','pro_lifetime','basic_monthly','growth_monthly','business_monthly','enterprise_monthly','basic_annual','growth_annual','business_annual','enterprise_annual','workspace_monthly','workspace_annual') THEN
    RAISE EXCEPTION 'Unsupported billing product';
  END IF;

  INSERT INTO public.wsm_payment_transactions
    (reference,user_id,product_code,amount_kobo,currency,payment_status,paid_at)
  VALUES
    (p_reference,p_user_id,p_product_code,p_amount_kobo,p_currency,'success',COALESCE(p_paid_at,now_at))
  ON CONFLICT (reference) DO NOTHING;
  GET DIAGNOSTICS inserted_count = ROW_COUNT;

  IF inserted_count = 0 THEN
    IF EXISTS (SELECT 1 FROM public.wsm_payment_transactions WHERE reference=p_reference AND user_id=p_user_id AND product_code=p_product_code AND amount_kobo=p_amount_kobo AND currency=p_currency) THEN
      RETURN jsonb_build_object('activated',true,'already_processed',true,'product_code',p_product_code);
    END IF;
    RAISE EXCEPTION 'Payment reference has already been used for a different transaction';
  END IF;

  IF p_product_code IN ('pro_monthly','pro_annual','pro_lifetime','basic_monthly','growth_monthly','business_monthly','enterprise_monthly','basic_annual','growth_annual','business_annual','enterprise_annual') THEN
    SELECT expires_at INTO current_expiry
    FROM public.wsm_billing_subscriptions WHERE user_id=p_user_id FOR UPDATE;
    IF p_product_code='pro_lifetime' THEN
      next_expiry := NULL;
    ELSIF p_product_code='pro_monthly' OR p_product_code LIKE '%_monthly' THEN
      next_expiry := GREATEST(COALESCE(current_expiry,now_at),now_at) + interval '1 month';
    ELSE
      next_expiry := GREATEST(COALESCE(current_expiry,now_at),now_at) + interval '1 year';
    END IF;
    INSERT INTO public.wsm_billing_subscriptions
      (user_id,plan_code,status,started_at,expires_at,last_payment_reference,amount_kobo,currency,updated_at)
    VALUES
      (p_user_id,p_product_code,'active',now_at,next_expiry,p_reference,p_amount_kobo,p_currency,now_at)
    ON CONFLICT (user_id) DO UPDATE SET
      plan_code=EXCLUDED.plan_code,
      status='active',
      started_at=EXCLUDED.started_at,
      expires_at=EXCLUDED.expires_at,
      last_payment_reference=EXCLUDED.last_payment_reference,
      amount_kobo=EXCLUDED.amount_kobo,
      currency=EXCLUDED.currency,
      updated_at=now_at;
  ELSE
    SELECT expires_at INTO current_expiry
    FROM public.workspace_entitlements WHERE user_id=p_user_id FOR UPDATE;
    IF p_product_code='workspace_monthly' THEN
      next_expiry := GREATEST(COALESCE(current_expiry,now_at),now_at) + interval '1 month';
    ELSE
      next_expiry := GREATEST(COALESCE(current_expiry,now_at),now_at) + interval '1 year';
    END IF;
    INSERT INTO public.workspace_entitlements
      (user_id,plan_code,status,expires_at,updated_at)
    VALUES
      (p_user_id,p_product_code,'active',next_expiry,now_at)
    ON CONFLICT (user_id) DO UPDATE SET
      plan_code=EXCLUDED.plan_code,
      status='active',
      expires_at=EXCLUDED.expires_at,
      updated_at=now_at;
  END IF;

  RETURN jsonb_build_object('activated',true,'already_processed',false,'product_code',p_product_code,'expires_at',next_expiry);
END;
$function$;

REVOKE ALL ON FUNCTION public.activate_wsm_paystack_payment(uuid,text,text,bigint,text,timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.activate_wsm_paystack_payment(uuid,text,text,bigint,text,timestamptz) TO service_role;
