# Media acceptance audit — 22.12.2026

## Scope

Read-only review of the production news/service image flow, followed by one defensive hardening change in the media cleanup path. No production business rows were modified.

## Verified implementation

- News and service editors prepare the image on-device, then call `rapid-processor` with Telegram `initData`, business ID, target ID, and encoded image.
- `rapid-processor` validates Telegram `initData` (HMAC + age), checks ownership through `media_prepare` / `owner_ctx`, enforces the 2 MiB output limit, and identifies JPEG/PNG/WebP from file signatures.
- The server writes to `slotly-media` with a unique object path, then attaches the URL to the matching post/service. If attach fails, the newly uploaded object is removed. On replacement, the old object is removed after the new URL is attached.
- Service image changes route through `owner_api` → `owner_api_v2` → `owner_api_v1` → `owner_service_image_set`; the live production function chain contains the `service_image_set` action.
- The public client catalog includes `services.image_url` and renders a fallback when an image URL is invalid or fails to load.

## Production checks

- `slotly-media`: public read bucket, 2 MiB limit, allowed MIME types JPEG/PNG/WebP.
- `slotly-qr-private`: private read bucket, 2 MiB limit, PNG only.
- No Storage object policies were found. Writes are performed server-side using the Edge Function's privileged client, not direct client writes.
- `anon` and `authenticated` do not have EXECUTE on `media_prepare`, `media_attach`, `owner_service_image_set`, `owner_api`, or `owner_ctx`; `service_role` does.
- A database-side negative test using a non-owner Telegram ID and a synthetic business UUID confirmed that both `media_prepare` and `owner_service_image_set` reject the operation as forbidden.
- Current production data contains 1 service image and 2 news images (counts only; no row contents exposed).
- Supabase Advisors returned no warning/critical findings; all three advisor categories completed.
- The last-24-hour function log window contained two POST requests to `rapid-processor`, both HTTP 200. Request logs do not include the action/body, so these cannot be attributed to news/service image uploads.

## Hardening change

`pathOf()` in `supabase/functions/rapid-processor/index.ts` now only accepts cleanup URLs that:
- match the configured Supabase project origin;
- begin exactly with the expected public Storage bucket path;
- contain no encoded slash or backslash;
- have exactly the expected path depth and no traversal segments.

This prevents cleanup from interpreting an arbitrary host/path as one of this project's stored media objects.

The updated function is deployed as `rapid-processor` ACTIVE v6. No SQL migration was needed.

## Still requires a real Telegram session

- News: upload → replace → remove, then confirm public client display.
- Service: upload → replace → remove, then confirm the client catalog thumbnail and booking still work.
- Negative runtime cases: over 2 MiB, unsupported file, stale/invalid Telegram initData, another business ID, and another target ID.
- Repeat on Android and iOS. Static checks and a synthetic database ownership test do not replace these device-level checks.