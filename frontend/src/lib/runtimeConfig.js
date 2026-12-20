const env = import.meta.env || {};

export const SUPABASE_URL = String(env.VITE_SUPABASE_URL || '').replace(/\/+$/, '');
export const SUPABASE_ANON_KEY = String(env.VITE_SUPABASE_ANON_KEY || '');

export function edgeFunctionUrl(name) {
  if (!SUPABASE_URL || !name || !/^[a-z0-9-]+$/i.test(name)) return null;
  return `${SUPABASE_URL}/functions/v1/${name}`;
}

/* All frontend Edge Function requests have a finite lifetime. */
export async function fetchWithTimeout(url, options = {}, timeoutMs = 20000) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeoutId);
  }
}
