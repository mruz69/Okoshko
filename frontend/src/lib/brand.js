import { SCHEMES, applyAccent, isHex, schemeHex, readableAccent } from './accent.js';
import { setForcedMode } from './theme.js';

/* Оформление записи для клиентов (бренд бизнеса, тариф Pro).
   Тема приходит с сервера в get_public_business.theme:
   {scheme, accent, radius, font, emoji, mode}. Значения проверяет сервер (SQL brand_clean),
   здесь тоже проверяем, чтобы случайная ошибка не сломала экран. */

const SYSTEM_STACK = "ui-sans-serif, system-ui, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji'";

/* lg, xl, 2xl */
export const RADII = {
  sharp: ['0.125rem', '0.25rem', '0.375rem'],
  normal: ['0.5rem', '0.75rem', '1rem'],
  round: ['0.75rem', '1rem', '1.5rem'],
};

export const FONTS = {
  system: SYSTEM_STACK,
  serif: "ui-serif, Georgia, Cambria, 'Times New Roman', Times, serif",
  rounded: "ui-rounded, 'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Quicksand, Nunito, 'Arial Rounded MT Bold', system-ui, sans-serif",
};

/* Режим для клиентов: auto (как в Telegram), light или dark. Список дублируется в SQL (brand_clean). */
export const MODES = ['auto', 'light', 'dark'];

export const DEFAULT_BRAND = { scheme: 'blue', accent: null, radius: 'normal', font: 'system', emoji: '', mode: 'auto' };

export function normalizeBrand(t) {
  const b = { ...DEFAULT_BRAND };
  if (!t || typeof t !== 'object') return b;
  if (t.scheme === 'custom' || SCHEMES.some((s) => s.id === t.scheme)) b.scheme = t.scheme;
  if (isHex(t.accent)) b.accent = t.accent.toLowerCase();
  if (RADII[t.radius]) b.radius = t.radius;
  if (FONTS[t.font]) b.font = t.font;
  if (typeof t.emoji === 'string' && t.emoji.length <= 24) b.emoji = t.emoji;
  if (MODES.includes(t.mode)) b.mode = t.mode;
  if (b.scheme === 'custom' && !b.accent) b.scheme = 'blue';
  return b;
}

export function brandEmoji(theme) {
  return normalizeBrand(theme).emoji;
}

/* Цвет кнопки с учётом читаемости белого текста */
export function brandAccentHex(b) {
  const hex = b.scheme === 'custom' ? b.accent : schemeHex(b.scheme);
  return readableAccent(hex);
}

function brandCss(b) {
  const r = RADII[b.radius];
  return `:root:root { --r-lg: ${r[0]}; --r-xl: ${r[1]}; --r-2xl: ${r[2]}; --font-sans: ${FONTS[b.font]}; }`;
}

const STYLE_ID = 'slotly-brand';

/* Применить тему к странице. Пустая тема возвращает стандартный вид. */
export function applyBrand(theme) {
  const b = normalizeBrand(theme);
  /* Принудительный светлый или тёмный режим бизнеса; личный выбор на устройстве не перезаписывается */
  setForcedMode(b.mode === 'auto' ? null : b.mode);
  applyAccent(brandAccentHex(b));
  let el = document.getElementById(STYLE_ID);
  if (b.radius === 'normal' && b.font === 'system') {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('style');
    el.id = STYLE_ID;
    document.head.appendChild(el);
  }
  el.textContent = brandCss(b);
}

/* Последняя тема бизнеса запоминается на устройстве, чтобы при следующем открытии цвета
   были верными сразу, ещё до ответа сервера. Главная копия всегда с сервера. */
const KEY = 'slotly_brand_';

export function getCachedBrand(slug) {
  if (!slug) return null;
  try {
    const raw = window.localStorage.getItem(KEY + slug);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

export function cacheBrand(slug, theme) {
  if (!slug) return;
  try {
    if (theme && typeof theme === 'object') window.localStorage.setItem(KEY + slug, JSON.stringify(theme));
    else window.localStorage.removeItem(KEY + slug);
  } catch (e) {
    /* не страшно */
  }
}
// конец файла brand.js
