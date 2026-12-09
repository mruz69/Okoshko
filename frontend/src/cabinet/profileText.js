import { errMsg } from './moreText';

/* Строки экрана «Контакты и адрес». Лежат здесь, чтобы не трогать moreText.js */
const T = {
  'menu.title': 'Контакты и адрес',
  'menu.hint': 'Телефон, Instagram, адрес и карта для клиентов',
  title: 'Контакты и адрес',
  intro: 'Клиенты увидят это на главной странице записи и смогут позвонить, открыть Instagram или карту одним нажатием.',
  phone: 'Телефон',
  phoneHint: 'Например, +375 29 123-45-67',
  instagram: 'Instagram',
  instagramHint: 'Имя профиля или ссылка. Например, olezha.bany',
  address: 'Адрес',
  addressHint: 'Например, ул. Парковая, 5',
  map: 'Ссылка на карту',
  mapHint: 'В Google Картах или Яндекс Картах нажмите «Поделиться» и скопируйте ссылку. Она должна начинаться с https://',
  save: 'Сохранить',
  saved: 'Сохранено',
  retry: 'Повторить',
  'err.invalid_phone': 'Телефон указан неверно. Используйте цифры, плюс, пробелы, скобки и дефис.',
  'err.invalid_instagram': 'Имя в Instagram указано неверно. Допустимы латинские буквы, цифры, точка и подчёркивание.',
  'err.invalid_url': 'Ссылка должна начинаться с https://',
  'err.address_too_long': 'Адрес слишком длинный (до 200 знаков).',
};

export function tpf(key) {
  return T[key] || key;
}

export function profErr(e) {
  const raw = String((e && (e.code || e.message)) || e || '');
  const hit = Object.keys(T).find((k) => k.indexOf('err.') === 0 && raw.indexOf(k.slice(4)) !== -1);
  return hit ? T[hit] : errMsg(e);
}
// конец файла profileText.js
