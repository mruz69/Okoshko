/* Акцентный цвет приложения.
   Акцент это палитра blue (кнопки, ссылки, выделение). Её цвета лежат в переменных --c-blue-50 ... --c-blue-900
   (см. index.css). Здесь по одному цвету строится вся палитра для светлой и тёмной темы
   и вставляется как отдельный тег <style>, который перекрывает значения из index.css.
   Синяя схема не вставляет ничего: действуют цвета из index.css. */

/* Готовые схемы. hex это цвет кнопки (оттенок 600): белый текст на нём читается. */
export const SCHEMES = [
  { id: 'blue', hex: '#2563eb' },
  { id: 'green', hex: '#15803d' },
  { id: 'violet', hex: '#7c3aed' },
  { id: 'rose', hex: '#e11d48' },
  { id: 'orange', hex: '#c2410c' },
  { id: 'graphite', hex: '#374151' },
];

const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];
const DARK_SURFACE = [28, 31, 38]; /* цвет карточек в тёмной теме (см. index.css) */

export function isHex(v) {
  return typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);
}

function hexToRgb(hex) {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

function rgbToHsl([r, g, b]) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return [h, s * 100, l * 100];
}

function hslToRgb(h, s, l) {
  s /= 100;
  l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)].map((x) => Math.round(x * 255));
}

function luminance([r, g, b]) {
  const c = [r, g, b].map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

export function contrast(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/* Белый или тёмный текст на этом цвете (для кнопок со своим цветом) */
export function textOn(hex) {
  const rgb = hexToRgb(hex);
  return contrast(rgb, [255, 255, 255]) >= contrast(rgb, [17, 24, 39]) ? '#ffffff' : '#111827';
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* Палитра для светлой темы: оттенок 600 равен выбранному цвету */
export function lightScale(hex) {
  const [h, s, l] = rgbToHsl(hexToRgb(hex));
  const l300 = 78;
  const L = {
    50: 97,
    100: 93,
    200: 87,
    300: l300,
    400: l + (l300 - l) * 0.6,
    500: l + (l300 - l) * 0.3,
    600: l,
    700: l * 0.92,
    800: l * 0.78,
    900: l * 0.65,
  };
  const out = {};
  for (const k of SHADES) out[k] = k === 600 ? hexToRgb(hex) : hslToRgb(h, s, clamp(L[k], 3, 98));
  return out;
}

/* Палитра для тёмной темы: тёмные подложки (50-300) и светлые тексты (700-900) */
export function darkScale(hex) {
  const [h, s, l] = rgbToHsl(hexToRgb(hex));
  const sTint = Math.min(s, 60);
  const sSolid = Math.min(s, 90);
  /* оттенок 600: достаточно светлый, чтобы быть видным на тёмном фоне, и достаточно тёмный для белого текста */
  let l600 = l;
  for (let x = l; x <= 62; x += 1) {
    l600 = x;
    if (contrast(hslToRgb(h, sSolid, x), DARK_SURFACE) >= 3.6) break;
  }
  const L = { 50: 16, 100: 21, 200: 27, 300: 36, 400: l600 + 15, 500: l600 + 8, 600: l600, 700: 76, 800: 83, 900: 89 };
  const out = {};
  for (const k of SHADES) {
    const sat = k <= 300 ? sTint : k >= 700 ? Math.min(s, 95) : sSolid;
    out[k] = hslToRgb(h, sat, clamp(L[k], 3, 98));
  }
  return out;
}

/* Если белый текст на цвете плохо читается, затемняем цвет, пока контраст не достигнет нормы */
export function readableAccent(hex, min = 4.5) {
  if (!isHex(hex)) return hex;
  const [h, s, l0] = rgbToHsl(hexToRgb(hex));
  let rgb = hexToRgb(hex);
  let l = l0;
  while (contrast(rgb, [255, 255, 255]) < min && l > 4) {
    l -= 1;
    rgb = hslToRgb(h, s, l);
  }
  return '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('');
}

/* Переменные палитры для предпросмотра внутри одного блока (style={...}) */
export function accentVars(hex, dark) {
  const scale = dark ? darkScale(hex) : lightScale(hex);
  const out = {};
  for (const k of SHADES) out['--c-blue-' + k] = scale[k].join(' ');
  return out;
}

/* Оттенок фона: нейтральные цвета (white, page, gray, slate) берут тон акцента.
   Яркость остаётся как у обычных цветов, меняется только слабая окраска, поэтому читаемость не страдает.
   [яркость, насыщенность в процентах] */
const NEUTRALS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];
const TINT_LIGHT = {
  white: [98.5, 60],
  page: [98.5, 60],
  gray: { 50: [95.5, 40], 100: [93, 34], 200: [89, 26], 300: [82, 18], 400: [60, 12], 500: [39, 11], 600: [30, 12], 700: [23, 14], 800: [15, 16], 900: [10, 18] },
};
const TINT_DARK = {
  white: [13.5, 20],
  page: [9.5, 20],
  gray: { 50: [9.5, 20], 100: [18.5, 20], 200: [24, 18], 300: [31, 16], 400: [47, 12], 500: [61, 12], 600: [70, 12], 700: [80, 14], 800: [89, 16], 900: [95.5, 18] },
};

export function tintVars(hex, dark) {
  const [h, s] = rgbToHsl(hexToRgb(hex));
  const f = clamp(s / 35, 0, 1); /* бесцветный акцент почти не окрашивает фон */
  const T = dark ? TINT_DARK : TINT_LIGHT;
  const rgb = (pair) => hslToRgb(h, pair[1] * f, pair[0]).join(' ');
  const out = { '--c-white': rgb(T.white), '--c-page': rgb(T.page) };
  for (const k of NEUTRALS) {
    const v = rgb(T.gray[k]);
    out['--c-gray-' + k] = v;
    out['--c-slate-' + k] = v;
  }
  return out;
}

function cssVars(obj) {
  return Object.keys(obj)
    .map((k) => `${k}: ${obj[k]};`)
    .join(' ');
}

function vars(scale) {
  return SHADES.map((k) => `--c-blue-${k}: ${scale[k].join(' ')};`).join(' ');
}

/* Текст стилей: двойной селектор нужен, чтобы перекрыть index.css независимо от порядка подключения.
   tint добавляет оттенок фона, withAccent=false оставляет палитру акцента из index.css. */
export function accentCss(hex, tint = false, withAccent = true) {
  const light = (withAccent ? vars(lightScale(hex)) : '') + (tint ? ' ' + cssVars(tintVars(hex, false)) : '');
  const dark = (withAccent ? vars(darkScale(hex)) : '') + (tint ? ' ' + cssVars(tintVars(hex, true)) : '');
  return `:root:root { ${light} } :root:root.dark { ${dark} }`;
}

const STYLE_ID = 'slotly-accent';

export function clearAccent() {
  const el = document.getElementById(STYLE_ID);
  if (el) el.remove();
}

/* hex = цвет кнопки; пустое значение или синий по умолчанию убирают переопределение палитры.
   tint = true дополнительно окрашивает фон в оттенок акцента. */
export function applyAccent(hex, tint = false) {
  const plain = !isHex(hex) || hex.toLowerCase() === SCHEMES[0].hex;
  if (plain && !tint) {
    clearAccent();
    return;
  }
  const base = isHex(hex) ? hex : SCHEMES[0].hex;
  let el = document.getElementById(STYLE_ID);
  if (!el) {
    el = document.createElement('style');
    el.id = STYLE_ID;
    document.head.appendChild(el);
  }
  el.textContent = accentCss(base, tint, !plain);
}

export function schemeHex(id) {
  const s = SCHEMES.find((x) => x.id === id);
  return s ? s.hex : SCHEMES[0].hex;
}
// конец файла accent.js
