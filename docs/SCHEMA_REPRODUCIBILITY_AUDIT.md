# Supabase schema audit — 22.12.2026

## Scope and method

This document records a read-only catalog inspection of the production Supabase project on 22 December 2026. It is an inventory of the current remote schema, not a replacement for the missing initial schema migration and not a claim that the database can currently be rebuilt from Git.

The inspection used the Supabase table catalog, migration history, PostgreSQL catalogs (\`pg_class\`, \`pg_proc\`, \`pg_namespace\`), \`pg_policies\`, and \`information_schema.triggers\`. No application rows or secret values are included.

## Public schema inventory

- **31 tables** exist in \`public\`.
- **31/31 tables have RLS enabled.**
- No views were returned from \`information_schema.views\` for \`public\`.
- The table catalog includes:

\`\`\`text
booking_events
booking_items
bookings
business_cleanup_log
business_posts
business_presets
business_visits
businesses
client_actions
client_error_codes
client_identities
clients
expenses
inbound_messages
integrations
lifecycle_settings
notification_buttons
notification_outbox
notification_templates
owner_actions
plans
resources
reviews
services
staff
staff_services
subscriptions
telegram_phones
time_blocks
trial_grants
work_days
\`\`\`

There are 12 RLS-enabled tables without policies. They were separately checked: \`anon\`, \`authenticated\`, and \`service_role\` do not have direct SELECT grants on those tables. They are deny-by-default tables used through server-side RPC paths; the Supabase Advisor informational note is not evidence of public table access.

## Function and privilege inventory

The \`public\` schema contains 164 functions:

- 143 are \`SECURITY DEFINER\`.
- All 143 \`SECURITY DEFINER\` functions have an explicit \`search_path\` setting.
- Neither \`anon\` nor \`authenticated\` has EXECUTE privilege on those 143 functions.
- 137 of the 143 are executable by \`service_role\`.

This is a privilege inventory, not a full behavioral review of every function body. The API entry points, action registries, and selected privileged helpers were separately inspected during the technical audit. Full contract tests for every RPC remain future work.

## Remote migration history vs Git

The remote database reports eight migration records:

| Version | Name |
|---|---|
| \`20261217141750\` | \`harden_definer_search_path_and_storage_writes\` |
| \`20261217141826\` | \`move_btree_gist_to_extensions_schema\` |
| \`20261218123334\` | \`add_brand_text_color\` |
| \`20261218124940\` | \`stage20_media_uploads\` |
| \`20261219122154\` | \`client_service_image_urls\` |
| \`20261220135440\` | \`set_search_path_on_helper_functions\` |
| \`20261220135644\` | \`move_notification_worker_secret_to_vault\` |
| \`20261220135714\` | \`reinstall_pg_net_in_extensions_schema\` |

Seven corresponding SQL files are present in \`supabase/migrations/\`. The source for \`20261217141750_harden_definer_search_path_and_storage_writes\` is still missing from Git.

The initial schema baseline that created the core tables, roles, RPCs, and registries is also absent. The current schema can be inspected remotely, but a clean project cannot yet be reconstructed from the repository alone.

## Reproducibility decision

Do **not** invent an initial baseline, generate a migration from partial catalog output, or replay guessed SQL against production.

The safe next step is to obtain a complete schema-only dump from the linked Supabase project (including functions, triggers, policies, grants, extensions, and storage policies), compare it against the tracked migration history, and then add a reviewed baseline/recovery procedure for a separate clean environment. Keep the missing historical migration explicitly marked as unresolved until its exact SQL or a trustworthy source diff is recovered.
