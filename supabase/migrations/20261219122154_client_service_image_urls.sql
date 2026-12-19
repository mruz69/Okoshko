-- Ensure the client bootstrap includes service media URLs.
-- Catalog.jsx consumes business.services directly from get_public_business().
CREATE OR REPLACE FUNCTION public.get_public_business(p_slug text)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT jsonb_build_object(
    'id', b.id,
    'slug', b.slug,
    'name', b.name,
    'vertical', b.vertical,
    'terminology', b.terminology,
    'timezone', b.timezone,
    'currency', b.currency,
    'locale', b.locale,
    'booking_rules', b.settings -> 'booking_rules',
    'booking_mode', coalesce((SELECT p.booking_mode FROM public.business_presets p WHERE p.code = b.vertical), 'appointment'),
    'theme', CASE WHEN public.has_feature(b.id, 'custom_theme') THEN public.brand_clean(b.settings -> 'theme') ELSE NULL END,
    'about', CASE WHEN coalesce(b.settings ->> 'about_visible', 'true') <> 'false' THEN b.about ELSE '' END,
    'about_visible', coalesce(b.settings ->> 'about_visible', 'true') <> 'false',
    'reviews_available', public.has_feature(b.id, 'reviews'),
    'news_available', true,
    'services', coalesce((
      SELECT jsonb_agg(jsonb_build_object(
        'id', s.id,
        'title', s.title,
        'description', s.description,
        'price', s.price,
        'duration_minutes', s.duration_minutes,
        'category', s.category,
        'image_url', s.image_url
      ) ORDER BY s.sort_order, s.title)
      FROM public.services s
      WHERE s.business_id = b.id AND s.is_active
    ), '[]'::jsonb),
    'resources', coalesce((
      SELECT jsonb_agg(jsonb_build_object(
        'id', r.id,
        'name', r.name,
        'description', r.description,
        'capacity', r.capacity,
        'price_per_night', r.price_per_night,
        'check_in_time', r.check_in_time,
        'check_out_time', r.check_out_time,
        'min_nights', r.min_nights
      ) ORDER BY r.sort_order, r.name)
      FROM public.resources r
      WHERE r.business_id = b.id AND r.is_active
    ), '[]'::jsonb),
    'staff', coalesce((
      SELECT jsonb_agg(jsonb_build_object(
        'id', st.id,
        'name', st.name,
        'role', st.role
      ) ORDER BY st.created_at)
      FROM public.staff st
      WHERE st.business_id = b.id AND st.is_active
    ), '[]'::jsonb)
  )
  FROM public.businesses b
  WHERE b.slug = lower(p_slug);
$function$;
