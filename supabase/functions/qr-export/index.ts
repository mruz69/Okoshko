import { createClient } from "npm:@supabase/supabase-js@2";

const BOT_TOKEN = Deno.env.get("BOT_TOKEN") ?? "";
const SUPABASE_URL = (Deno.env.get("SUPABASE_URL") ?? "").replace(/\/$/, "");
function readSecretKey(): string {
  try {
    const keys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
    if (keys && keys.default) return String(keys.default);
  } catch {
    console.error("secret_keys_parse_failed");
  }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
}
const SERVICE_KEY = readSecretKey();
const BUCKET = "slotly-media";
const MAX_BYTES = 2 * 1024 * 1024;
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const db = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function hmacSha256(key: Uint8Array, data: string): Promise<Uint8Array> {
  const cryptoKey = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", cryptoKey, new TextEncoder().encode(data)));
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
async function verifyInitData(initData: string): Promise<number | null> {
  if (!initData || !BOT_TOKEN) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) return null;
  params.delete("hash");
  const entries = Array.from(params.entries()).sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
  const checkString = entries.map(([key, value]) => key + "=" + value).join("\n");
  const secret = await hmacSha256(new TextEncoder().encode("WebAppData"), BOT_TOKEN);
  const calculated = toHex(await hmacSha256(secret, checkString));
  if (!safeEqual(calculated, hash.toLowerCase())) return null;
  const authDate = Number(params.get("auth_date"));
  const now = Math.floor(Date.now() / 1000);
  if (!authDate || now - authDate > 86400 || authDate - now > 300) return null;
  try {
    const user = JSON.parse(params.get("user") || "null");
    return user && Number.isSafeInteger(user.id) && user.id > 0 ? user.id : null;
  } catch {
    return null;
  }
}
function reply(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}
function decodePng(value: string): Uint8Array | null {
  try {
    const binary = atob(value);
    if (binary.length < 24 || binary.length > MAX_BYTES) return null;
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    const signature = [137, 80, 78, 71, 13, 10, 26, 10];
    return signature.every((v, i) => bytes[i] === v) ? bytes : null;
  } catch {
    return null;
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    const origin = req.headers.get("origin") === "https://web.telegram.org"
      ? "https://web.telegram.org"
      : "*";
    return new Response(null, { status: 204, headers: { ...CORS, "Access-Control-Allow-Origin": origin } });
  }
  if (req.method === "GET") {
    const path = new URL(req.url).searchParams.get("path") ?? "";
    if (!/^[0-9a-f-]{36}\\/qr\\/booking-[0-9a-f-]{36}\\.png$/i.test(path)) {
      return new Response("Not found", { status: 404 });
    }
    const { data: file, error } = await db.storage.from(BUCKET).download(path);
    if (error || !file) return new Response("Not found", { status: 404 });
    const origin = req.headers.get("origin") === "https://web.telegram.org"
      ? "https://web.telegram.org"
      : "*";
    return new Response(file, {
      status: 200,
      headers: {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Headers": "content-type",
        "Content-Type": "image/png",
        "Content-Disposition": 'attachment; filename="slotly-qr.png"',
        "Cache-Control": "private, max-age=60",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }
  if (req.method !== "POST") return reply({ ok: false, error: "method_not_allowed" }, 405);
  if (!BOT_TOKEN || !SUPABASE_URL || !SERVICE_KEY) return reply({ ok: false, error: "server_misconfigured" }, 500);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return reply({ ok: false, error: "bad_json" }, 400);
  }
  const telegramId = await verifyInitData(String(body.initData ?? ""));
  if (!telegramId) return reply({ ok: false, error: "unauthorized" }, 401);

  const businessId = String(body.business_id ?? "");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(businessId)) {
    return reply({ ok: false, error: "bad_request" }, 400);
  }
  const bytes = decodePng(String(body.data ?? ""));
  if (!bytes) return reply({ ok: false, error: "bad_image" }, 415);

  const { error: ownerError } = await db.rpc("owner_ctx", { p_tg: telegramId, p_business: businessId });
  if (ownerError) return reply({ ok: false, error: "forbidden" }, 403);

  const folder = businessId + "/qr";
  const { data: oldFiles, error: listError } = await db.storage.from(BUCKET).list(folder, { limit: 50 });
  if (listError) {
    console.error("qr_list_failed", listError.message);
    return reply({ ok: false, error: "storage_unavailable" }, 503);
  }

  const fileName = "booking-" + crypto.randomUUID() + ".png";
  const path = folder + "/" + fileName;
  const { error: uploadError } = await db.storage.from(BUCKET).upload(path, bytes, {
    contentType: "image/png",
    cacheControl: "60",
    upsert: false,
  });
  if (uploadError) {
    console.error("qr_upload_failed", uploadError.message);
    return reply({ ok: false, error: "storage_unavailable" }, 503);
  }

  const obsolete = (oldFiles ?? []).map((file) => folder + "/" + file.name);
  if (obsolete.length) {
    const { error } = await db.storage.from(BUCKET).remove(obsolete);
    if (error) console.error("qr_old_files_cleanup_failed", error.message);
  }

  const url = SUPABASE_URL + "/functions/v1/qr-export?path=" + encodeURIComponent(path);
  return reply({ ok: true, data: { url, file_name: "slotly-qr.png" } });
});
