import { ownerApi } from './lib';
import { setThemeMode } from '../lib/theme.js';
import { SCHEMES, applyAccent, schemeHex } from '../lib/accent.js';

/* Оформление кабинета: режим (авто/светлая/тёмная) и цветовая схема.
   Режим запоминает lib/theme.js, схему запоминаем здесь (на этом устройстве),
   чтобы кабинет открывался сразу в нужном цвете, не дожидаясь ответа сервера.
   Главная копия лежит на сервере (staff.settings.theme) и применяется на любом устройстве. */

const KEY = 'slotly_cab_scheme';

function validScheme(id) {
  return SCHEMES.some((s) => s.id === id) ? id : 'blue';
}

export function getCabinetScheme() {
  try {
    return validScheme(window.localStorage.getItem(KEY));
  } catch (e) {
    return 'blue';
  }
}

function cacheScheme(id) {
  try {
    if (id === 'blue') window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, id);
  } catch (e) {
    /* не страшно: схема просто не запомнится на устройстве */
  }
}

/* Применить тему {mode, scheme} и запомнить её на устройстве */
export function applyCabinetTheme(theme) {
  const mode = theme && (theme.mode === 'light' || theme.mode === 'dark') ? theme.mode : 'auto';
  const scheme = validScheme(theme && theme.scheme);
  setThemeMode(mode);
  applyAccent(schemeHex(scheme));
  cacheScheme(scheme);
}

/* Сразу при открытии кабинета: цвет из памяти устройства */
export function restoreCabinetScheme() {
  applyAccent(schemeHex(getCabinetScheme()));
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
