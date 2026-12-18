-- Add an optional customer-facing text color to the business brand theme.
-- Kept in sync with public.brand_clean and public.owner_brand_save.

CREATE OR REPLACE FUNCTION public.brand_clean(p jsonb)
RETURNS jsonb
LANGUAGE sql
IMMUTABLE
SET search_path TO 'public'
AS $function$
  SELECT jsonb_build_object(
    'scheme', CASE WHEN p ->> 'scheme' IN ('blue','green','violet','rose','orange','graphite','custom') THEN p ->> 'scheme' ELSE 'blue' END,
    'accent', CASE WHEN p ->> 'accent' ~ '^#[0-9a-fA-F]{6}$' THEN lower(p ->> 'accent') ELSE NULL END,
    'text', CASE WHEN p ->> 'text' ~ '^#[0-9a-fA-F]{6}$' THEN lower(p ->> 'text') ELSE NULL END,
    'radius', CASE WHEN p ->> 'radius' IN ('sharp','normal','round') THEN p ->> 'radius' ELSE 'normal' END,
    'font', CASE WHEN p ->> 'font' IN ('system','serif','rounded','inter','roboto','montserrat','nunito','manrope','playfair','lora','comfortaa') THEN p ->> 'font' ELSE 'system' END,
    'emoji', CASE WHEN p ->> 'emoji' IS NOT NULL AND char_length(p ->> 'emoji') BETWEEN 1 AND 12 AND p ->> 'emoji' !~ '[[:alnum:]<>&"{}]' THEN p ->> 'emoji' ELSE '' END,
    'mode', CASE WHEN p ->> 'mode' IN ('auto','light','dark') THEN p ->> 'mode' ELSE 'auto' END
  );
$function$;

CREATE OR REPLACE FUNCTION public.owner_brand_save(p_tg bigint, p_params jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_b uuid := nullif(p_params ->> 'business_id', '')::uuid;
  v_new jsonb := p_params -> 'theme';
  v_old jsonb;
  v_clean jsonb;
BEGIN
  PERFORM public.owner_ctx(p_tg, v_b);
  IF NOT public.has_feature(v_b, 'custom_theme') THEN
    RAISE EXCEPTION 'feature_locked';
  END IF;
  IF v_new IS NULL OR jsonb_typeof(v_new) <> 'object' THEN
    RAISE EXCEPTION 'invalid_theme';
  END IF;

  IF NOT (v_new ? 'mode') THEN
    SELECT b.settings -> 'theme' INTO v_old
    FROM public.businesses b
    WHERE b.id = v_b;
    v_new := v_new || jsonb_build_object('mode', public.brand_clean(v_old) ->> 'mode');
  END IF;

  v_clean := public.brand_clean(v_new);

  IF (v_new ? 'scheme' AND coalesce(v_new ->> 'scheme', '') <> v_clean ->> 'scheme')
    OR (v_new ? 'radius' AND coalesce(v_new ->> 'radius', '') <> v_clean ->> 'radius')
    OR (v_new ? 'font' AND coalesce(v_new ->> 'font', '') <> v_clean ->> 'font')
    OR (v_new ? 'mode' AND coalesce(v_new ->> 'mode', '') <> v_clean ->> 'mode')
    OR (v_new ? 'accent' AND lower(coalesce(v_new ->> 'accent', '')) <> coalesce(v_clean ->> 'accent', ''))
    OR (v_new ? 'text' AND lower(coalesce(v_new ->> 'text', '')) <> coalesce(v_clean ->> 'text', ''))
    OR (v_new ? 'emoji' AND coalesce(v_new ->> 'emoji', '') <> v_clean ->> 'emoji')
    OR (v_clean ->> 'scheme' = 'custom' AND v_clean ->> 'accent' IS NULL)
  THEN
    RAISE EXCEPTION 'invalid_theme';
  END IF;

  UPDATE public.businesses
  SET settings = jsonb_set(coalesce(settings, '{}'::jsonb), '{theme}', v_clean, true)
  WHERE id = v_b;

  RETURN jsonb_build_object('allowed', true, 'theme', v_clean);
END;
$function$;

DO $test$
DECLARE
  v jsonb;
BEGIN
  v := public.brand_clean('{"text":"#123456"}'::jsonb);
  IF v ->> 'text' IS DISTINCT FROM '#123456' THEN
    RAISE EXCEPTION 'brand_clean should preserve a valid text color';
  END IF;

  v := public.brand_clean('{"text":"not-a-color"}'::jsonb);
  IF v -> 'text' IS DISTINCT FROM 'null'::jsonb THEN
    RAISE EXCEPTION 'brand_clean should reject an invalid text color';
  END IF;

  v := public.brand_clean('{}'::jsonb);
  IF NOT (v ? 'text') OR v -> 'text' IS DISTINCT FROM 'null'::jsonb THEN
    RAISE EXCEPTION 'brand_clean should add a nullable text key for old themes';
  END IF;
END;
$test$;
