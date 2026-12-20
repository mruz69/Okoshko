-- pg_net 0.20.4 is non-relocatable. Supabase documents moving its extension
-- registration out of public by dropping and recreating it in extensions.
-- Before applying this migration, the live request queue was checked and was empty.
-- Stored pg_net response rows are short-lived diagnostics (6-hour TTL).
DROP EXTENSION pg_net;
CREATE EXTENSION pg_net WITH SCHEMA extensions;
