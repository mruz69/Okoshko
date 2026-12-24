-- Prevent onboarding from being completed without any active workdays.
-- The client wizard validates interactively; this server-side guard protects direct API calls too.
CREATE OR REPLACE FUNCTION public.owner_act_onboarding_finish(p_tg bigint, p_params jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_b uuid := nullif(p_params->>'business_id', '')::uuid;
  v_ctx record;
  v_tz text;
  v_serv jsonb := coalesce(p_params->'services', '[]'::jsonb);
  v_week jsonb := coalesce(p_params->'week', public.onboarding_default_week());
  v_n_serv int;
  v_n_days int;
  v_added int := 0;
  v_gen boolean := false;
  s jsonb;
BEGIN
  IF v_b IS NULL THEN RAISE EXCEPTION 'bad_request'; END IF;
  SELECT * INTO v_ctx FROM public.owner_ctx(p_tg, v_b);
  SELECT timezone INTO v_tz FROM public.businesses WHERE id = v_b;

  IF coalesce(p_params->>'ack', '') <> 'true' THEN RAISE EXCEPTION 'terms_required'; END IF;
  IF jsonb_typeof(v_serv) <> 'array' OR jsonb_typeof(v_week) <> 'object' THEN
    RAISE EXCEPTION 'bad_request';
  END IF;
  IF jsonb_array_length(v_serv) > 30 THEN RAISE EXCEPTION 'bad_request'; END IF;

  SELECT count(*) INTO v_n_serv FROM public.services WHERE business_id = v_b;
  SELECT count(*) INTO v_n_days
    FROM public.work_days w
    JOIN public.staff st ON st.id = w.staff_id
    WHERE st.business_id = v_b;

  -- Existing schedules are preserved. For a first schedule, at least one weekday must be active.
  IF v_n_days = 0 AND NOT EXISTS (
    SELECT 1
    FROM jsonb_each(v_week) AS d(day_key, day_value)
    WHERE d.day_key IN ('1', '2', '3', '4', '5', '6', '7')
      AND jsonb_typeof(d.day_value) = 'object'
  ) THEN
    RAISE EXCEPTION 'work_days_required';
  END IF;

  IF v_n_serv = 0 THEN
    IF jsonb_array_length(v_serv) = 0 THEN RAISE EXCEPTION 'services_required'; END IF;
    FOR s IN SELECT value FROM jsonb_array_elements(v_serv) LOOP
      PERFORM public.owner_api(
        p_tg,
        'service_save',
        jsonb_build_object(
          'business_id', v_b,
          'title', coalesce(s->>'title', ''),
          'description', '',
          'price', coalesce(s->'price', '0'::jsonb),
          'duration_minutes', coalesce(s->'duration_minutes', '30'::jsonb),
          'buffer_minutes', 0
        )
      );
      v_added := v_added + 1;
    END LOOP;
  END IF;

  IF v_n_days = 0 THEN
    PERFORM public.owner_api(
      p_tg,
      'schedule_generate',
      jsonb_build_object(
        'business_id', v_b,
        'from', ((now() AT TIME ZONE v_tz)::date)::text,
        'days', 30,
        'week', v_week,
        'overwrite', false
      )
    );
    v_gen := true;
  END IF;

  UPDATE public.businesses
    SET settings = coalesce(settings, '{}'::jsonb)
      || jsonb_build_object(
        'terms_ack_at',
        coalesce(settings->>'terms_ack_at', to_char(now() AT TIME ZONE 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')),
        'onboarding_done_at',
        coalesce(settings->>'onboarding_done_at', to_char(now() AT TIME ZONE 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'))
      )
    WHERE id = v_b;

  RETURN jsonb_build_object(
    'business_id', v_b,
    'services_added', v_added,
    'schedule_generated', v_gen
  );
END;
$function$;
