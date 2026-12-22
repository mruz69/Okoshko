import { createClient } from "npm:@supabase/supabase-js@2";

const BOT_TOKEN = Deno.env.get("BOT_TOKEN") ?? "";
const SUPABASE_URL = (Deno.env.get("SUPABASE_URL") ?? "").replace(/\/$/, "");
const MAX_BYTES = 2 * 1024 * 1024;
const BUCKET = "slotly-media";
const QR_BUCKET = "slotly-qr-private";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type TgUser = {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  language_code?: string;
};

function readSecretKey(): string {
  try {
    const keys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
    if (keys && keys.default) return String(keys.default);
  } catch {
    console.error("secret_keys_parse_failed");
  }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
}

const db = createClient(SUPABASE_URL, readSecretKey(), {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function hmacSha256(key: Uint8Array, data: string): Promise<Uint8Array> {
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    key,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return new Uint8Array(
    await crypto.subtle.sign("HMAC", cryptoKey, new TextEncoder().encode(data)),
  );
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function verifyInitData(
  initData: string,
  maxAgeSeconds = 86400,
): Promise<TgUser | null> {
  if (!initData || !BOT_TOKEN) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) return null;
  params.delete("hash");

  const entries = Array.from(params.entries());
  entries.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
  const checkString = entries.map(([key, value]) => key + "=" + value).join("\n");
  const secret = await hmacSha256(new TextEncoder().encode("WebAppData"), BOT_TOKEN);
  const calculated = toHex(await hmacSha256(secret, checkString));
  if (!safeEqual(calculated, hash.toLowerCase())) return null;

  const authDate = Number(params.get("auth_date"));
  const now = Math.floor(Date.now() / 1000);
  if (!authDate || now - authDate > maxAgeSeconds || authDate - now > 300) return null;

  try {
    const user = JSON.parse(params.get("user") || "null");
    if (!user || typeof user.id !== "number") return null;
    return user as TgUser;
  } catch {
    return null;
  }
}

function reply(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" },
  });
}

function errorCode(error: unknown): string {
  const message = String((error as { message?: string })?.message ?? error ?? "");
  const known = message.match(/\b(bad_request|forbidden|feature_locked|invalid_url|post_not_found|service_not_found)\b/);
  return known?.[1] ?? "internal";
}

function statusFor(code: string): number {
  if (code === "unauthorized") return 401;
  if (code === "forbidden" || code === "feature_locked") return 403;
  if (code === "post_not_found" || code === "service_not_found") return 404;
  if (code === "image_too_large") return 413;
  if (code === "bad_image") return 415;
  if (code === "internal") return 500;
  return 400;
}

function decodeBase64(value: string): Uint8Array | null {
  try {
    const binary = atob(value);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

function sniffImage(bytes: Uint8Array): { mime: string; ext: string } | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mime: "image/jpeg", ext: "jpg" };
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  ) {
    return { mime: "image/png", ext: "png" };
  }
  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  ) {
    return { mime: "image/webp", ext: "webp" };
  }
  return null;
}

function pathOf(url: unknown, businessId: string, kind: string, targetId: string | null): string | null {
  if (typeof url !== "string" || !url) return null;
  try {
    const parsed = new URL(url);
    const projectOrigin = new URL(SUPABASE_URL).origin;
    if (
      parsed.origin !== projectOrigin ||
      parsed.username ||
      parsed.password ||
      parsed.search ||
      parsed.hash
    ) return null;

    const marker = "/storage/v1/object/public/" + BUCKET + "/";
    if (!parsed.pathname.startsWith(marker)) return null;

    const rawPath = parsed.pathname.slice(marker.length);
    // Stored media paths are generated by this function and never need encoded separators.
    if (/%2f|%5c/i.test(rawPath)) return null;
    const path = decodeURIComponent(rawPath);
    const segments = path.split("/");
    const expectedPrefix = kind === "logo" || kind === "cover"
      ? businessId + "/" + kind + "-"
      : businessId + "/" + kind + "/" + String(targetId ?? "") + "/";
    const expectedSegments = kind === "logo" || kind === "cover" ? 2 : 4;
    if (
      !path.startsWith(expectedPrefix) ||
      segments.length !== expectedSegments ||
      segments.some((part) => !part || part === "." || part === ".." || part.includes("\\"))
    ) return null;
    return path;
  } catch {
    return null;
  }
}

async function removeFile(path: string | null): Promise<void> {
  if (!path) return;
  const { error } = await db.storage.from(BUCKET).remove([path]);
  if (error) console.error("media_remove_failed", error.message);
}

async function prepare(
  telegramId: number,
  businessId: string,
  kind: string,
  targetId: string | null,
) {
  return await db.rpc("media_prepare", {
    p_tg: telegramId,
    p_business: businessId,
    p_kind: kind,
    p_target: targetId,
  });
}

async function attach(
  telegramId: number,
  businessId: string,
  kind: string,
  targetId: string | null,
  url: string | null,
) {
  if (kind === "service") {
    return await db.rpc("owner_api", {
      p_tg: telegramId,
      p_action: "service_image_set",
      p_params: { business_id: businessId, id: targetId, image_url: url },
    });
  }
  return await db.rpc("media_attach", {
    p_tg: telegramId,
    p_business: businessId,
    p_kind: kind,
    p_target: targetId,
    p_url: url,
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "POST") return reply({ ok: false, error: "method_not_allowed" }, 405);
  if (!BOT_TOKEN || !SUPABASE_URL || !readSecretKey()) {
    return reply({ ok: false, error: "server_misconfigured" }, 500);
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return reply({ ok: false, error: "bad_json" }, 400);
  }

  const user = await verifyInitData(String(body.initData ?? ""));
  if (!user) return reply({ ok: false, error: "unauthorized" }, 401);

  const params = body.params && typeof body.params === "object" && !Array.isArray(body.params)
    ? body.params as Record<string, unknown>
    : {};
  const action = String(body.action ?? "");
  if (action === "qr_upload") {
    const businessId = String(params.business_id ?? "");
    const base64 = String(params.data ?? "");
    if (!UUID_RE.test(businessId) || !base64 || base64.length > Math.ceil(MAX_BYTES * 1.5)) {
      return reply({ ok: false, error: "bad_image" }, 415);
    }
    const { error: ownerError } = await db.rpc("owner_ctx", { p_tg: user.id, p_b: businessId });
    if (ownerError) return reply({ ok: false, error: "forbidden" }, 403);
    const bytes = decodeBase64(base64);
    if (!bytes || bytes.length > MAX_BYTES || !sniffImage(bytes) || sniffImage(bytes)?.mime !== "image/png") {
      return reply({ ok: false, error: "bad_image" }, 415);
    }
    const path = businessId + "/qr.png";
    const { error: uploadError } = await db.storage.from(QR_BUCKET).upload(path, bytes, {
      contentType: "image/png", upsert: true, cacheControl: "300",
    });
    if (uploadError) {
      console.error("qr_upload_failed", uploadError.message);
      return reply({ ok: false, error: "internal" }, 500);
    }
    const { data: signed, error: signError } = await db.storage.from(QR_BUCKET).createSignedUrl(path, 3600, {
      download: "slotly-qr.png",
    });
    if (signError || !signed?.signedUrl) {
      console.error("qr_sign_failed", signError?.message ?? "missing_url");
      return reply({ ok: false, error: "internal" }, 500);
    }
    return reply({ ok: true, data: { url: signed.signedUrl, expires_in: 3600 } });
  }
  const kind = String(params.kind ?? "");
  const businessId = String(params.business_id ?? "");
  const targetRaw = params.target_id == null ? "" : String(params.target_id);
  const targetId = targetRaw || null;

  if (!["upload", "remove"].includes(action)) return reply({ ok: false, error: "bad_request" }, 400);
  if (!["logo", "cover", "post", "service"].includes(kind)) return reply({ ok: false, error: "bad_request" }, 400);
  if (!UUID_RE.test(businessId)) return reply({ ok: false, error: "bad_request" }, 400);
  if ((kind === "post" || kind === "service") && (!targetId || !UUID_RE.test(targetId))) {
    return reply({ ok: false, error: "bad_request" }, 400);
  }
  if ((kind === "logo" || kind === "cover") && targetId) {
    return reply({ ok: false, error: "bad_request" }, 400);
  }

  const { data: prepared, error: prepareError } = await prepare(user.id, businessId, kind, targetId);
  if (prepareError) {
    const code = errorCode(prepareError);
    return reply({ ok: false, error: code }, statusFor(code));
  }

  const oldPath = pathOf(prepared?.old_url, businessId, kind, targetId);

  if (action === "remove") {
    const { data: attached, error: attachError } = await attach(user.id, businessId, kind, targetId, null);
    if (attachError) {
      const code = errorCode(attachError);
      return reply({ ok: false, error: code }, statusFor(code));
    }
    await removeFile(oldPath);
    return reply({
      ok: true,
      data: kind === "logo" || kind === "cover"
        ? { url: null, profile: attached?.profile ?? {} }
        : { url: null, image_url: null },
    });
  }

  const base64 = String(params.data ?? "");
  if (!base64 || base64.length > Math.ceil(MAX_BYTES * 1.5)) {
    return reply({ ok: false, error: base64 ? "image_too_large" : "bad_image" }, base64 ? 413 : 415);
  }
  const bytes = decodeBase64(base64);
  if (!bytes) return reply({ ok: false, error: "bad_image" }, 415);
  if (bytes.length > MAX_BYTES) return reply({ ok: false, error: "image_too_large" }, 413);
  const image = sniffImage(bytes);
  if (!image) return reply({ ok: false, error: "bad_image" }, 415);

  const fileName = Date.now().toString(36) + "-" + crypto.randomUUID().slice(0, 8) + "." + image.ext;
  const path = kind === "post" || kind === "service"
    ? businessId + "/" + kind + "/" + targetId + "/" + fileName
    : businessId + "/" + kind + "-" + fileName;

  const { error: uploadError } = await db.storage.from(BUCKET).upload(path, bytes, {
    contentType: image.mime,
    upsert: false,
    cacheControl: "31536000",
  });
  if (uploadError) {
    console.error("media_upload_failed", uploadError.message);
    return reply({ ok: false, error: "internal" }, 500);
  }

  const url = SUPABASE_URL + "/storage/v1/object/public/" + BUCKET + "/" + path;
  const { data: attached, error: attachError } = await attach(user.id, businessId, kind, targetId, url);
  if (attachError) {
    await removeFile(path);
    const code = errorCode(attachError);
    return reply({ ok: false, error: code }, statusFor(code));
  }

  if (oldPath && oldPath !== path) await removeFile(oldPath);

  return reply({
    ok: true,
    data: kind === "logo" || kind === "cover"
      ? { url, profile: attached?.profile ?? {} }
      : { url, image_url: url },
  });
});
