// Ссылка на документацию (PDF лежит в frontend/public и отдаётся Vercel).
import { openUrl } from './lib';

export const DOC_URL = 'https://okoshko-xi.vercel.app/Documentation.pdf';
export const DOC_PATH = '/Documentation.pdf';

const TEXT = {
  'doc.title': 'Документация',
  'doc.hint': 'Инструкция по работе в Slotly (PDF)',
};

export function tdoc(key) {
  return TEXT[key] || key;
}

export function openDoc() {
  openUrl(DOC_URL);
}
// конец файла docLink.js
