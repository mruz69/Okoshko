import WebApp from '@twa-dev/sdk';
import { edgeFunctionUrl, fetchWithTimeout, SUPABASE_ANON_KEY } from './runtimeConfig.js';

const API_URL = edgeFunctionUrl('dynamic-processor');

/* Единая точка связи с сервером. initData подписан Telegram, сервер проверяет подпись. */
export async function api(action, params = {}, initDataOverride) {
  if (!API_URL || !SUPABASE_ANON_KEY) return { status: 0, ok: false, error: 'config_missing' };
  try {
    const res = await fetchWithTimeout(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: SUPABASE_ANON_KEY },
      body: JSON.stringify({
        initData: initDataOverride !== undefined ? initDataOverride : WebApp.initData,
        action,
        params,
      }),
    });
    let data = null;
    try {
      data = await res.json();
    } catch (e) {
      data = null;
    }
    if (!data || typeof data !== 'object' || Array.isArray(data) || typeof data.ok !== 'boolean') {
      return { status: res.status, ok: false, error: 'bad_response' };
    }
    return { ...data, status: res.status };
  } catch (e) {
    return { status: 0, ok: false, error: 'network' };
  }
}
