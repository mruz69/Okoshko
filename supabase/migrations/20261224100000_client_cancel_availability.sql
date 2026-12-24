-- Keep the client cancellation control in sync with the server-side cancel policy.
-- The write RPC remains authoritative and independently enforces the same rule.
CREATE OR REPLACE FUNCTION public.my_bookings(p_telegram_id bigint)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', bk.id,
        'business_id', bk.business_id,
        'business_name', b.name,
        'slug', b.slug,
        'staff_id', bk.staff_id,
        'starts_at', bk.starts_at,
        'ends_at', bk.ends_at,
        'status', bk.status,
        'total_price', bk.total_price,
        'currency', b.currency,
        'timezone', b.timezone,
        'items', (
          SELECT coalesce(jsonb_agg(i.service_title ORDER BY i.service_title), '[]'::jsonb)
          FROM public.booking_items i
          WHERE i.booking_id = bk.id
        ),
        'service_ids', (
          SELECT coalesce(jsonb_agg(i.service_id), '[]'::jsonb)
          FROM public.booking_items i
          WHERE i.booking_id = bk.id AND i.service_id IS NOT NULL
        ),
        'can_cancel', coalesce(
          bk.status IN ('pending', 'confirmed')
          AND CASE
            WHEN NOT public.has_feature(bk.business_id, 'cancel_policy') THEN true
            WHEN (b.settings -> 'cancel_policy' ->> 'min_hours') IS NULL THEN true
            ELSE now() <= bk.starts_at - make_interval(
              hours => ((b.settings -> 'cancel_policy' ->> 'min_hours')::integer)
            )
          END,
          false
        ),
        'can_reschedule', coalesce(
          bk.staff_id IS NOT NULL
          AND bk.starts_at > now()
          AND EXISTS (
            SELECT 1 FROM public.booking_items i
            WHERE i.booking_id = bk.id
          )
          AND NOT EXISTS (
            SELECT 1 FROM public.booking_items i
            WHERE i.booking_id = bk.id AND i.service_id IS NULL
          )
          AND NOT (
            public.has_feature(bk.business_id, 'cancel_policy')
            AND (b.settings -> 'cancel_policy' ->> 'min_hours') IS NOT NULL
            AND now() > bk.starts_at - make_interval(
              hours => ((b.settings -> 'cancel_policy' ->> 'min_hours')::integer)
            )
          ),
          false
        )
      )
      ORDER BY bk.starts_at
    ),
    '[]'::jsonb
  )
  FROM public.bookings bk
  JOIN public.businesses b ON b.id = bk.business_id
  WHERE bk.status IN ('pending', 'confirmed')
    AND bk.ends_at >= now()
    AND bk.client_id IN (
      SELECT ci.client_id
      FROM public.client_identities ci
      WHERE ci.channel = 'telegram'
        AND ci.external_id = p_telegram_id::text
    );
$function$;
