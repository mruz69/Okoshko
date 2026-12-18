import { SCHEMES, applyAccent, isHex, schemeHex, readableAccent, contrast } from './accent.js';
import { setForcedMode } from './theme.js';

/* Оформление записи для клиентов (бренд бизнеса, тариф Pro).
   Тема приходит с сервера в get_public_business.theme:
   {scheme, accent, radius, font, emoji, mode}. Значения проверяет сервер (SQL brand_clean),
   здесь тоже проверяем, чтобы случайная ошибка не сломала экран. */

const SYSTEM_STACK = "ui-sans-serif, system-ui, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji'";

const SERIF_STACK = "ui-serif, Georgia, Cambria, 'Times New Roman', Times, serif";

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
  inter: "'Inter', " + SYSTEM_STACK,
  roboto: "'Roboto', " + SYSTEM_STACK,
  montserrat: "'Montserrat', " + SYSTEM_STACK,
  nunito: "'Nunito', " + SYSTEM_STACK,
  manrope: "'Manrope', " + SYSTEM_STACK,
  playfair: "'Playfair Display', " + SERIF_STACK,
  lora: "'Lora', " + SERIF_STACK,
  comfortaa: "'Comfortaa', " + SYSTEM_STACK,
};

/* Шрифты Google Fonts (все с кириллицей): ключ -> имя семейства и толщины для запроса.
   Список ключей дублируется в SQL (brand_clean), менять в обоих местах. Шрифт грузится только
   выбранный; пока он не загрузился или если Google недоступен, работает запасной стек выше. */
export const GOOGLE_FONTS = {
  inter: { family: 'Inter', weights: '400;500;600;700' },
  roboto: { family: 'Roboto', weights: '400;500;700' },
  montserrat: { family: 'Montserrat', weights: '400;500;600;700' },
  nunito: { family: 'Nunito', weights: '400;500;600;700' },
  manrope: { family: 'Manrope', weights: '400;500;600;700' },
  playfair: { family: 'Playfair Display', weights: '400;500;600;700' },
  lora: { family: 'Lora', weights: '400;500;600;700' },
  comfortaa: { family: 'Comfortaa', weights: '400;500;600;700' },
};

/* Подключить шрифт один раз (повторный вызов ничего не делает). Для системных ключей ничего не грузит. */
export function loadFont(key) {
  const g = GOOGLE_FONTS[key];
  if (!g || typeof document === 'undefined') return;
  const id = 'slotly-font-' + key;
  if (document.getElementById(id)) return;
  const link = document.createElement('link');
  link.id = id;
  link.rel = 'stylesheet';
  link.href = 'https://fonts.googleapis.com/css2?family=' + g.family.replace(/ /g, '+') + ':wght@' + g.weights + '&display=swap';
  document.head.appendChild(link);
}

/* Режим для клиентов: auto (как в Telegram), light или dark. Список дублируется в SQL (brand_clean). */
export const MODES = ['auto', 'light', 'dark'];

export const DEFAULT_BRAND = { scheme: 'blue', accent: null, text: null, radius: 'normal', font: 'system', emoji: '', mode: 'auto' };

export function normalizeBrand(t) {
  const b = { ...DEFAULT_BRAND };
  if (!t || typeof t !== 'object') return b;
  if (t.scheme === 'custom' || SCHEMES.some((s) => s.id === t.scheme)) b.scheme = t.scheme;
  if (isHex(t.accent)) b.accent = t.accent.toLowerCase();
  if (isHex(t.text)) b.text = t.text.toLowerCase();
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

/* Один выбранный цвет текста автоматически подстраивается под текущую тему,
   если контраст с поверхностью ниже WCAG AA (4.5:1). */
function hexRgb(hex) {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

export function brandTextColor(theme, dark = false) {
  const fallback = dark ? '#f8fafc' : '#111827';
  const candidate = isHex(theme && theme.text) ? theme.text.toLowerCase() : fallback;
  const background = dark ? [28, 31, 38] : [255, 255, 255];
  return contrast(hexRgb(candidate), background) >= 4.5 ? candidate : fallback;
}

/* Цвет кнопки с учётом читаемости белого текста */
export function brandAccentHex(b) {
  const hex = b.scheme === 'custom' ? b.accent : schemeHex(b.scheme);
  return readableAccent(hex);
}

function brandCss(b) {
  const r = RADII[b.radius];
  const textRules = `
    :root:root .slotly-client .text-gray-900,
    :root:root .slotly-client .text-slate-900,
    :root:root .slotly-client .text-gray-800,
    :root:root .slotly-client .text-slate-800,
    :root:root .slotly-client .text-gray-700,
    :root:root .slotly-client .text-slate-700 { color: var(--brand-text-light) !important; }
    :root:root.dark .slotly-client .text-gray-900,
    :root:root.dark .slotly-client .text-slate-900,
    :root:root.dark .slotly-client .text-gray-800,
    :root:root.dark .slotly-client .text-slate-800,
    :root:root.dark .slotly-client .text-gray-700,
    :root:root.dark .slotly-client .text-slate-700 { color: var(--brand-text-dark) !important; }
  `;
  return `:root:root {
    --r-lg: ${r[0]}; --r-xl: ${r[1]}; --r-2xl: ${r[2]};
    --font-sans: ${FONTS[b.font]};
    --brand-text-light: ${brandTextColor(b, false)};
    --brand-text-dark: ${brandTextColor(b, true)};
  } ${textRules}`;
}

const STYLE_ID = 'slotly-brand';

/* Применить тему к странице. Пустая тема возвращает стандартный вид. */
export function applyBrand(theme) {
  const b = normalizeBrand(theme);
  /* Принудительный светлый или тёмный режим бизнеса; личный выбор на устройстве не перезаписывается */
  setForcedMode(b.mode === 'auto' ? null : b.mode);
  applyAccent(brandAccentHex(b));
  loadFont(b.font);
  let el = document.getElementById(STYLE_ID);
  if (b.radius === 'normal' && b.font === 'system' && !b.text) {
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
