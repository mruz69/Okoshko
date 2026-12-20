-- Keep the scheduled worker's shared secret encrypted in Supabase Vault.
-- The original cron command is read under the postgres role, so this migration copies
-- the existing value without returning it, then replaces the literal with a Vault lookup.
DO $migration$
DECLARE
  v_secret text;
  v_command text;
BEGIN
  SELECT (regexp_match(command, $pattern$'x-worker-secret'\s*,\s*'([^']+)'$pattern$))[1],
         command
    INTO v_secret, v_command
    FROM cron.job
   WHERE jobid = 1
     AND jobname = 'slotly-notifications';

  IF v_secret IS NULL OR length(v_secret) < 32 THEN
    RAISE EXCEPTION 'notification_worker_secret_missing_or_invalid';
  END IF;

  PERFORM vault.create_secret(
    v_secret,
    'slotly-notifications-worker',
    'Shared secret used by the scheduled notification worker'
  );

  v_command := regexp_replace(
    v_command,
    $pattern$'x-worker-secret'\s*,\s*'[^']+'$pattern$,
    $replacement$'x-worker-secret', (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'slotly-notifications-worker')$replacement$
  );

  PERFORM cron.alter_job(1, command := v_command);
END
$migration$;
