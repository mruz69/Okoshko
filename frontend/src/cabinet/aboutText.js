import { errorText } from './lib';

const S = {
  'menu.title': 'О нас',
  'menu.hint': 'Описание на главной странице для клиентов',
  title: 'О нас',
  intro: 'Короткий рассказ о вас: клиенты увидят его на главной странице записи.',
  label: 'Описание',
  hint: 'До 500 знаков',
  visible: 'Показывать клиентам',
  hiddenNote: 'Блок скрыт: текст сохранится, но клиенты его не увидят.',
  save: 'Сохранить',
  saved: 'Сохранено',
  retry: 'Повторить',
  too_long: 'Слишком длинный текст: не больше 500 знаков.',
};

export const tab = (k) => S[k] || k;

export function aboutErr(e) {
  const code = String((e && (e.code || e.error || e.message)) || '');
  if (code.indexOf('about_too_long') !== -1) return S.too_long;
  return errorText(e);
}
// конец файла aboutText.js
