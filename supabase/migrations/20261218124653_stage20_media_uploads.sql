-- Stage 20: upload images for news posts and services.
-- Existing logo/cover behavior remains Pro-only; post/service images are available on all plans.
-- Public bucket reads remain public. Upload/attach operations stay behind the authenticated Edge Function.

ALTER TABLE public.services ADD COLUMN IF NOT EXISTS image_url text;

DO $constraint$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.services'::regclass
      AND conname = 'services_image_url_https_check'
  ) THEN
    ALTER TABLE public.services
      ADD CONSTRAINT services_image_url_https_check
      CHECK (
        image_url IS NULL OR (
          image_url ~* '^https://[^[:space:]]+$'
          AND char_length(image_url) <= 1000
        )
      );
  END IF;
END;
$constraint$;

CREATE OR REPLACE FUNCTION public.media_prepare(
  p_tg bigint, p_business uuid, p_kind text, p_target uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_old text;
BEGIN
  IF p_kind NOT IN ('logo', 'cover', 'post', 'service') THEN
    RAISE EXCEPTION 'bad_request';
  END IF;

  PERFORM public.owner_ctx(p_tg, p_business);

  IF p_kind IN ('logo', 'cover') THEN
    IF p_target IS NOT NULL THEN RAISE EXCEPTION 'bad_request'; END IF;
    IF NOT public.has_feature(p_business, 'custom_theme') THEN
      RAISE EXCEPTION 'feature_locked';
    END IF;
    SELECT settings -> 'profile' ->> (p_kind || '_url')
      INTO v_old
      FROM public.businesses
      WHERE id = p_business;
  ELSIF p_target IS NULL THEN
    RAISE EXCEPTION 'bad_request';
  ELSIF p_kind = 'post' THEN
    SELECT image_url INTO v_old
      FROM public.business_posts
      WHERE id = p_target AND business_id = p_business;
    IF NOT FOUND THEN RAISE EXCEPTION 'post_not_found'; END IF;
  ELSE
    SELECT image_url INTO v_old
      FROM public.services
      WHERE id = p_target AND business_id = p_business;
    IF NOT FOUND THEN RAISE EXCEPTION 'service_not_found'; END IF;
  END IF;

  RETURN jsonb_build_object('old_url', v_old);
END;
$function$;

-- Backward-compatible signature for the existing logo/cover editor.
CREATE OR REPLACE FUNCTION public.media_prepare(
  p_tg bigint, p_business uuid, p_kind text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  RETURN public.media_prepare(p_tg, p_business, p_kind, NULL::uuid);
END;
$function$;

CREATE OR REPLACE FUNCTION public.media_attach(
  p_tg bigint, p_business uuid, p_kind text, p_target uuid, p_url text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_profile jsonb;
  v_image text;
BEGIN
  IF p_kind NOT IN ('logo', 'cover', 'post', 'service') THEN
    RAISE EXCEPTION 'bad_request';
  END IF;

  PERFORM public.owner_ctx(p_tg, p_business);

  IF p_kind IN ('logo', 'cover') THEN
    IF p_target IS NOT NULL THEN RAISE EXCEPTION 'bad_request'; END IF;
    IF NOT public.has_feature(p_business, 'custom_theme') THEN
      RAISE EXCEPTION 'feature_locked';
    END IF;
    IF p_url IS NOT NULL THEN
      IF p_url !~* '^https://[^[:space:]]+$'
        OR char_length(p_url) > 1000
        OR p_url NOT LIKE ('https://%/storage/v1/object/public/slotly-media/' || p_business::text || '/' || p_kind || '-%')
      THEN
        RAISE EXCEPTION 'invalid_url';
      END IF;
    END IF;

    SELECT coalesce(settings -> 'profile', '{}'::jsonb)
      INTO v_profile
      FROM public.businesses
      WHERE id = p_business;

    IF p_url IS NULL THEN
      v_profile := v_profile - (p_kind || '_url');
    ELSE
      v_profile := v_profile || jsonb_build_object(p_kind || '_url', p_url);
    END IF;

    UPDATE public.businesses
      SET settings = jsonb_set(coalesce(settings, '{}'::jsonb), '{profile}', v_profile, true)
      WHERE id = p_business;

    RETURN jsonb_build_object('profile', v_profile);
  END IF;

  IF p_target IS NULL THEN RAISE EXCEPTION 'bad_request'; END IF;

  IF p_url IS NOT NULL THEN
    IF p_url !~* '^https://[^[:space:]]+$'
      OR char_length(p_url) > 1000
      OR p_url NOT LIKE (
        'https://%/storage/v1/object/public/slotly-media/'
        || p_business::text || '/' || p_kind || '/' || p_target::text || '/%'
      )
    THEN
      RAISE EXCEPTION 'invalid_url';
    END IF;
  END IF;

  IF p_kind = 'post' THEN
    UPDATE public.business_posts
      SET image_url = p_url
      WHERE id = p_target AND business_id = p_business
      RETURNING image_url INTO v_image;
    IF NOT FOUND THEN RAISE EXCEPTION 'post_not_found'; END IF;
  ELSE
    UPDATE public.services
      SET image_url = p_url
      WHERE id = p_target AND business_id = p_business
      RETURNING image_url INTO v_image;
    IF NOT FOUND THEN RAISE EXCEPTION 'service_not_found'; END IF;
  END IF;

  RETURN jsonb_build_object('id', p_target, 'image_url', v_image);
END;
$function$;

-- Backward-compatible signature for the existing logo/cover editor.
CREATE OR REPLACE FUNCTION public.media_attach(
  p_tg bigint, p_business uuid, p_kind text, p_url text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  RETURN public.media_attach(p_tg, p_business, p_kind, NULL::uuid, p_url);
END;
$function$;

REVOKE ALL ON FUNCTION public.media_prepare(bigint, uuid, text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.media_prepare(bigint, uuid, text, uuid) TO service_role;
REVOKE ALL ON FUNCTION public.media_attach(bigint, uuid, text, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.media_attach(bigint, uuid, text, uuid, text) TO service_role;

CREATE OR REPLACE FUNCTION public.owner_service_image_set(
  p_tg bigint, p_business uuid, p_params jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_id uuid := public.rv_uuid(p_params ->> 'id');
  v_url text := nullif(btrim(coalesce(p_params ->> 'image_url', '')), '');
BEGIN
  PERFORM public.owner_ctx(p_tg, p_business);
  IF v_id IS NULL THEN RAISE EXCEPTION 'service_not_found'; END IF;
  RETURN public.media_attach(p_tg, p_business, 'service', v_id, v_url);
END;
$function$;

REVOKE ALL ON FUNCTION public.owner_service_image_set(bigint, uuid, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.owner_service_image_set(bigint, uuid, jsonb) TO service_role;

CREATE OR REPLACE FUNCTION public.owner_api_v1(p_tg bigint, p_action text, p_params jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_p jsonb := coalesce(p_params, '{}'::jsonb);
  v_b uuid;
BEGIN
  BEGIN
    v_b := nullif(v_p ->> 'business_id', '')::uuid;
  EXCEPTION WHEN OTHERS THEN
    RAISE EXCEPTION 'forbidden';
  END;

  CASE p_action
    WHEN 'bootstrap' THEN RETURN public.owner_bootstrap(p_tg, v_b, v_p);
    WHEN 'create_business' THEN RETURN public.owner_create_business(p_tg, v_b, v_p);
    WHEN 'service_save' THEN RETURN public.owner_service_save(p_tg, v_b, v_p);
    WHEN 'service_image_set' THEN RETURN public.owner_service_image_set(p_tg, v_b, v_p);
    WHEN 'service_active' THEN RETURN public.owner_service_active(p_tg, v_b, v_p);
    WHEN 'schedule_generate' THEN RETURN public.owner_schedule_generate(p_tg, v_b, v_p);
    WHEN 'work_day_set' THEN RETURN public.owner_work_day_set(p_tg, v_b, v_p);
    WHEN 'schedule_get' THEN RETURN public.owner_schedule_get(p_tg, v_b, v_p);
    WHEN 'block_add' THEN RETURN public.owner_block_add(p_tg, v_b, v_p);
    WHEN 'block_delete' THEN RETURN public.owner_block_delete(p_tg, v_b, v_p);
    WHEN 'bookings_list' THEN RETURN public.owner_bookings_list(p_tg, v_b, v_p);
    WHEN 'booking_create' THEN RETURN public.owner_booking_create(p_tg, v_b, v_p);
    WHEN 'booking_status' THEN RETURN public.owner_booking_status(p_tg, v_b, v_p);
    WHEN 'booking_reschedule' THEN RETURN public.owner_booking_reschedule(p_tg, v_b, v_p);
    WHEN 'clients_list' THEN RETURN public.owner_clients_list(p_tg, v_b, v_p);
    WHEN 'client_get' THEN RETURN public.owner_client_get(p_tg, v_b, v_p);
    WHEN 'client_save' THEN RETURN public.owner_client_save(p_tg, v_b, v_p);
    ELSE RAISE EXCEPTION 'invalid_action';
  END CASE;
END;
$function$;

CREATE OR REPLACE FUNCTION public.client_act_public_business2(p_user jsonb, p_params jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_slug text := public.cv_slug(p_params ->> 'slug');
  v_business jsonb;
  v_services jsonb;
BEGIN
  v_business := public.get_public_business(v_slug);
  IF v_business IS NULL THEN RAISE EXCEPTION 'business_not_found'; END IF;

  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', s.id,
        'title', s.title,
        'description', s.description,
        'price', s.price,
        'duration_minutes', s.duration_minutes,
        'category', s.category,
        'image_url', s.image_url
      )
      ORDER BY s.sort_order, s.title
    ),
    '[]'::jsonb
  )
  INTO v_services
  FROM public.businesses b
  JOIN public.services s ON s.business_id = b.id
  WHERE b.slug = lower(v_slug) AND s.is_active;

  v_business := jsonb_set(v_business, '{services}', v_services, true);
  RETURN jsonb_build_object('business', v_business);
END;
$function$;

REVOKE ALL ON FUNCTION public.client_act_public_business2(jsonb, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.client_act_public_business2(jsonb, jsonb) TO service_role;

UPDATE public.client_actions
  SET fn = 'client_act_public_business2'
  WHERE action = 'public_business';

CREATE OR REPLACE FUNCTION public.owner_act_post_save(p_tg bigint, p_params jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_b uuid := public.rv_uuid(p_params ->> 'business_id');
  v_id uuid := NULL;
  v_title text := btrim(coalesce(p_params ->> 'title', ''));
  v_body text := btrim(coalesce(p_params ->> 'body', ''));
  v_img text := nullif(btrim(coalesce(p_params ->> 'image_url', '')), '');
  v_link text := nullif(btrim(coalesce(p_params ->> 'link_url', '')), '');
  v_pub boolean := coalesce((p_params ->> 'is_published')::boolean, false);
  v_old_img text;
  v_row public.business_posts;
BEGIN
  PERFORM public.owner_ctx(p_tg, v_b);

  IF nullif(p_params ->> 'id', '') IS NOT NULL THEN
    v_id := public.rv_uuid(p_params ->> 'id');
    SELECT image_url INTO v_old_img
      FROM public.business_posts
      WHERE id = v_id AND business_id = v_b;
    IF NOT FOUND THEN RAISE EXCEPTION 'post_not_found'; END IF;
  END IF;

  IF v_title = '' THEN RAISE EXCEPTION 'title_required'; END IF;
  IF char_length(v_title) > 120 THEN RAISE EXCEPTION 'post_title_too_long'; END IF;
  IF char_length(v_body) > 5000 THEN RAISE EXCEPTION 'post_text_too_long'; END IF;

  IF v_img IS NOT NULL THEN
    IF v_img !~* '^https://[^[:space:]]+$' OR char_length(v_img) > 1000 THEN
      RAISE EXCEPTION 'invalid_url';
    END IF;
    IF (v_id IS NULL OR v_img NOT LIKE (
      'https://%/storage/v1/object/public/slotly-media/'
      || v_b::text || '/post/' || v_id::text || '/%'
    )) AND v_img IS DISTINCT FROM v_old_img THEN
      RAISE EXCEPTION 'invalid_url';
    END IF;
  END IF;

  IF v_link IS NOT NULL AND (v_link !~* '^https://[^[:space:]]+$' OR char_length(v_link) > 1000) THEN
    RAISE EXCEPTION 'invalid_url';
  END IF;

  IF v_id IS NULL THEN
    INSERT INTO public.business_posts
      (business_id, title, body, image_url, link_url, is_published, published_at)
    VALUES
      (v_b, v_title, v_body, v_img, v_link, v_pub, CASE WHEN v_pub THEN now() END)
    RETURNING * INTO v_row;
  ELSE
    UPDATE public.business_posts
      SET title = v_title,
          body = v_body,
          image_url = v_img,
          link_url = v_link,
          published_at = CASE
            WHEN v_pub AND NOT is_published THEN now()
            WHEN v_pub THEN coalesce(published_at, now())
            ELSE published_at
          END,
          is_published = v_pub
      WHERE id = v_id AND business_id = v_b
      RETURNING * INTO v_row;
    IF NOT FOUND THEN RAISE EXCEPTION 'post_not_found'; END IF;
  END IF;

  RETURN public.owner_post_json(v_row);
END;
$function$;

DO $test$
DECLARE
  v_slug text;
  v_result jsonb;
  v_business uuid := '11111111-1111-4111-8111-111111111111';
  v_post uuid := '22222222-2222-4222-8222-222222222222';
  v_img text;
  v_old_img text;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'services' AND column_name = 'image_url'
  ) THEN
    RAISE EXCEPTION 'services.image_url missing';
  END IF;

  IF has_function_privilege('anon', 'public.media_prepare(bigint,uuid,text,uuid)'::regprocedure, 'execute')
    OR has_function_privilege('anon', 'public.media_attach(bigint,uuid,text,uuid,text)'::regprocedure, 'execute')
    OR has_function_privilege('anon', 'public.owner_service_image_set(bigint,uuid,jsonb)'::regprocedure, 'execute')
    OR has_function_privilege('anon', 'public.client_act_public_business2(jsonb,jsonb)'::regprocedure, 'execute')
  THEN
    RAISE EXCEPTION 'new media functions must not be executable by anon';
  END IF;

  v_img := 'https://other.example/legacy.jpg';
  v_old_img := NULL;
  IF NOT ((NULL::uuid IS NULL OR v_img NOT LIKE (
    'https://%/storage/v1/object/public/slotly-media/' || v_business::text || '/post/' || v_post::text || '/%'
  )) AND v_img IS DISTINCT FROM v_old_img) THEN
    RAISE EXCEPTION 'new external post image should be rejected';
  END IF;

  v_old_img := v_img;
  IF ((v_post IS NULL OR v_img NOT LIKE (
    'https://%/storage/v1/object/public/slotly-media/' || v_business::text || '/post/' || v_post::text || '/%'
  )) AND v_img IS DISTINCT FROM v_old_img) THEN
    RAISE EXCEPTION 'unchanged legacy external image should remain valid';
  END IF;

  v_img := 'https://project.supabase.co/storage/v1/object/public/slotly-media/'
    || v_business::text || '/post/' || v_post::text || '/photo.jpg';
  v_old_img := NULL;
  IF ((v_post IS NULL OR v_img NOT LIKE (
    'https://%/storage/v1/object/public/slotly-media/' || v_business::text || '/post/' || v_post::text || '/%'
  )) AND v_img IS DISTINCT FROM v_old_img) THEN
    RAISE EXCEPTION 'business-scoped uploaded image should be valid';
  END IF;

  SELECT slug INTO v_slug
    FROM public.businesses
    WHERE EXISTS (SELECT 1 FROM public.services s WHERE s.business_id = businesses.id AND s.is_active)
    ORDER BY created_at
    LIMIT 1;

  IF v_slug IS NOT NULL THEN
    v_result := public.client_act_public_business2('{}'::jsonb, jsonb_build_object('slug', v_slug));
    IF jsonb_array_length(v_result -> 'business' -> 'services') > 0
      AND NOT ((v_result -> 'business' -> 'services' -> 0) ? 'image_url')
    THEN
      RAISE EXCEPTION 'public service image_url missing';
    END IF;
  END IF;
END;
$test$;
