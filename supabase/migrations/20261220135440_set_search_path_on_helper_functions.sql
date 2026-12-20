-- Stabilize name resolution for public helper functions flagged by the Supabase database linter.
-- These functions are not SECURITY DEFINER; this pins lookup to trusted schemas and preserves
-- explicit public helper references and built-in PostgreSQL functions.
ALTER FUNCTION public.client_u(jsonb) SET search_path = pg_catalog, public, extensions;
ALTER FUNCTION public.current_telegram_id() SET search_path = pg_catalog, public, extensions;
ALTER FUNCTION public.cv_date(text) SET search_path = pg_catalog, public, extensions;
ALTER FUNCTION public.cv_slug(text) SET search_path = pg_catalog, public, extensions;
ALTER FUNCTION public.cv_text(text, integer) SET search_path = pg_catalog, public, extensions;
ALTER FUNCTION public.cv_ts(text) SET search_path = pg_catalog, public, extensions;
ALTER FUNCTION public.cv_uuid(text) SET search_path = pg_catalog, public, extensions;
ALTER FUNCTION public.cv_uuid_list(jsonb, integer) SET search_path = pg_catalog, public, extensions;
ALTER FUNCTION public.editable_template_kinds() SET search_path = pg_catalog, public, extensions;
ALTER FUNCTION public.owner_breaks_ok(jsonb) SET search_path = pg_catalog, public, extensions;
ALTER FUNCTION public.owner_post_json(public.business_posts) SET search_path = pg_catalog, public, extensions;
