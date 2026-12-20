import WebApp from '@twa-dev/sdk';
import { edgeFunctionUrl, fetchWithTimeout, SUPABASE_ANON_KEY } from '../lib/runtimeConfig.js';

/* Вызов Edge Function загрузки картинок (в Supabase она называется rapid-processor)
   и подготовка картинки на телефоне: уменьшение и перекодирование. */
const MEDIA_URL = edgeFunctionUrl('rapid-processor');
const LIMITS = { logo: 512, cover: 1280, post: 1280, service: 800 };
const MAX_BYTES = 2 * 1024 * 1024;
const MAX_SOURCE_BYTES = 12 * 1024 * 1024;

export async function mediaCall(action, params) {
  if (!MEDIA_URL || !SUPABASE_ANON_KEY) throw new Error('config_missing');
  let res;
  try {
    res = await fetchWithTimeout(MEDIA_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: SUPABASE_ANON_KEY },
      body: JSON.stringify({ initData: WebApp.initData, action, params }),
    }, 60000);
  } catch (e) {
    throw new Error('network');
  }
  let json = null;
  try {
    json = await res.json();
  } catch (e) {
    json = null;
  }
  if (!json || typeof json !== 'object' || Array.isArray(json) || json.ok !== true) {
    throw new Error((json && json.error) || 'internal');
  }
  return json.data;
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('bad_image'));
    };
    img.src = url;
  });
}

function toBlob(canvas, type, quality) {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((b) => resolve(b), type, quality);
    } catch (e) {
      resolve(null);
    }
  });
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1] || '');
    r.onerror = () => reject(new Error('bad_image'));
    r.readAsDataURL(blob);
  });
}

/* Файл с телефона → base64 уменьшенной картинки. Логотип: WebP/PNG, остальные типы: JPEG. */
export async function prepareImage(file, kind) {
  if (!file || !LIMITS[kind]) throw new Error('bad_request');
  if (file.size > MAX_SOURCE_BYTES) throw new Error('image_too_large');
  const img = await loadImage(file);
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) throw new Error('bad_image');
  const k = Math.min(1, LIMITS[kind] / Math.max(iw, ih));
  const w = Math.max(1, Math.round(iw * k));
  const h = Math.max(1, Math.round(ih * k));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('bad_image');
  if (kind === 'cover') {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, w, h);
  }
  g.drawImage(img, 0, 0, w, h);
  let blob;
  if (kind === 'logo') {
    blob = await toBlob(canvas, 'image/webp', 0.9);
    if (!blob || blob.type !== 'image/webp') blob = await toBlob(canvas, 'image/png');
  } else {
    blob = await toBlob(canvas, 'image/jpeg', 0.85);
  }
  if (!blob) throw new Error('bad_image');
  if (blob.size > MAX_BYTES) throw new Error('image_too_large');
  return blobToBase64(blob);
}
// конец файла mediaApi.js
