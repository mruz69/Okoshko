import { ownerApi } from './lib';
import { setThemeMode, applyTheme } from '../lib/theme.js';
import { SCHEMES, applyAccent, schemeHex, isHex, readableAccent } from '../lib/accent.js';
import { buildOwnerThemeTokens } from './ownerThemeTokens.js';

/* Оформление кабинета: режим (авто/светлая/тёмная), цвет и оттенок фона.
   Режим запоминает lib/theme.js, цвет и оттенок запоминаем здесь (на этом устройстве),
   чтобы кабинет открывался сразу в нужном цвете, не дожидаясь ответа сервера.
   Главная копия лежит на сервере (staff.settings.theme) и применяется на любом устройстве.
   Тема: {scheme: blue|green|violet|rose|orange|graphite|custom, accent: '#rrggbb' или null, tint: true|false}. */

const KEY = 'slotly_cab_theme';
const DEFAULT = { scheme: 'blue', accent: null, tint: false };

export function normalizeCabinetTheme(t) {
  const out = { ...DEFAULT };
  if (!t || typeof t !== 'object') return out;
  if (isHex(t.accent)) out.accent = t.accent.toLowerCase();
  if (t.scheme === 'custom' && out.accent) out.scheme = 'custom';
  else if (SCHEMES.some((s) => s.id === t.scheme)) out.scheme = t.scheme;
  if (out.scheme !== 'custom') out.accent = null;
  out.tint = t.tint === true;
  return out;
}

export function getCabinetTheme() {
  try {
    const raw = window.localStorage.getItem(KEY);
    return normalizeCabinetTheme(raw ? JSON.parse(raw) : null);
  } catch (e) {
    return { ...DEFAULT };
  }
}

function cacheTheme(theme) {
  try {
    window.localStorage.removeItem('slotly_cab_scheme'); /* старый формат */
    if (theme.scheme === 'blue' && !theme.tint) window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, JSON.stringify(theme));
  } catch (e) {
    /* не страшно: тема просто не запомнится на устройстве */
  }
}

/* Цвет кнопки: свой цвет затемняем до читаемого, готовые схемы берём как есть */
function themeHex(theme) {
  return theme.scheme === 'custom' ? readableAccent(theme.accent) : schemeHex(theme.scheme);
}

function applyOwnerThemeColors(theme) {
  const root = document.documentElement;
  Object.entries(buildOwnerThemeTokens(theme)).forEach(([name, value]) => root.style.setProperty(name, value));
}

/* Применить тему {mode, scheme, accent, tint} и запомнить её на устройстве */
export function applyCabinetTheme(theme) {
  const mode = theme && (theme.mode === 'light' || theme.mode === 'dark') ? theme.mode : 'auto';
  const t = normalizeCabinetTheme(theme);
  setThemeMode(mode);
  applyAccent(themeHex(t), t.tint);
  applyOwnerThemeColors(t);
  cacheTheme(t);
  applyTheme(); /* перекрасить шапку и фон Telegram под новый цвет фона */
}

/* Сразу при открытии кабинета: цвет и оттенок из памяти устройства */
export function restoreCabinetScheme() {
  const t = getCabinetTheme();
  applyAccent(themeHex(t), t.tint);
  applyOwnerThemeColors(t);
}

/* После загрузки бизнеса: тема с сервера главнее. Ошибки молча игнорируем. */
export async function syncCabinetTheme(businessId) {
  try {
    applyCabinetTheme(await ownerApi('theme_get', { business_id: businessId }));
  } catch (e) {
    /* остаётся тема из памяти устройства */
  }
}
// конец файла themeSync.js
