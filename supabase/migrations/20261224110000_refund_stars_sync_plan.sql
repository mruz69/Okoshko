-- Synchronize a successful Telegram Stars refund with the business entitlement.
-- This RPC is service-role only; the bot calls it only after Telegram confirms the refund.
CREATE OR REPLACE FUNCTION public.admin_refund_stars_subscription(p_charge_id text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_business_id uuid;
  v_sub_id uuid;
  v_sub_status text;
  v_plan text;
  v_expires_at timestamptz;
  v_restore record;
  v_was_current boolean;
BEGIN
  IF p_charge_id IS NULL OR length(trim(p_charge_id)) = 0 OR length(p_charge_id) > 256 THEN
    RAISE EXCEPTION 'bad_request';
  END IF;

  -- Read the business key first, then lock business before subscription.
  -- This follows activate_subscription() lock order and avoids a refund/payment deadlock.
  SELECT s.business_id INTO v_business_id
  FROM public.subscriptions s
  WHERE s.provider = 'stars' AND s.external_id = p_charge_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'payment_not_found';
  END IF;

  SELECT b.plan, b.plan_expires_at INTO v_plan, v_expires_at
  FROM public.businesses b
  WHERE b.id = v_business_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'business_not_found';
  END IF;

  SELECT s.id, s.status INTO v_sub_id, v_sub_status
  FROM public.subscriptions s
  WHERE s.provider = 'stars'
    AND s.external_id = p_charge_id
    AND s.business_id = v_business_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'payment_not_found';
  END IF;

  IF v_sub_status = 'cancelled' THEN
    RETURN jsonb_build_object(
      'refunded', true,
      'already', true,
      'business_id', v_business_id,
      'plan', v_plan,
      'plan_expires_at', v_expires_at
    );
  END IF;

  v_was_current := v_sub_status IN ('active', 'past_due');

  UPDATE public.subscriptions
  SET status = 'cancelled'
  WHERE id = v_sub_id;

  -- Refunding an older, already superseded charge must not revoke a newer plan.
  IF v_was_current THEN
    SELECT s.id, s.plan_code, s.current_period_end, s.provider, s.status
    INTO v_restore
    FROM public.subscriptions s
    WHERE s.business_id = v_business_id
      AND s.id <> v_sub_id
      AND s.status IN ('trial', 'active', 'past_due', 'expired')
      AND s.current_period_end > now()
    ORDER BY s.current_period_end DESC, s.created_at DESC
    LIMIT 1
    FOR UPDATE;

    IF FOUND THEN
      UPDATE public.subscriptions
      SET status = CASE WHEN id = v_restore.id THEN 'active' ELSE status END
      WHERE id = v_restore.id;

      UPDATE public.businesses
      SET plan = v_restore.plan_code,
          plan_expires_at = v_restore.current_period_end
      WHERE id = v_business_id;

      v_plan := v_restore.plan_code;
      v_expires_at := v_restore.current_period_end;
    ELSE
      UPDATE public.businesses
      SET plan = 'free',
          plan_expires_at = NULL
      WHERE id = v_business_id;

      v_plan := 'free';
      v_expires_at := NULL;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'refunded', true,
    'already', false,
    'business_id', v_business_id,
    'plan', v_plan,
    'plan_expires_at', v_expires_at,
    'entitlement_changed', v_was_current
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_refund_stars_subscription(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_refund_stars_subscription(text) FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_refund_stars_subscription(text) TO service_role;
