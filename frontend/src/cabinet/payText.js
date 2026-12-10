import { BOT_USERNAME } from './config';

/* Оплата Pro в Telegram Stars (этап 15): счёт открывается в чате с ботом */
const S = {
  extend: 'Продлить Pro',
  buy: 'Подключить Pro',
  hint: 'Оплата в Telegram Stars. Откроется чат с ботом со счётом, срок Pro продлится на 30 дней. Вопросы по оплате: команда /paysupport в боте.',
};

export function tpay(key) {
  return S[key] !== undefined ? S[key] : key;
}

export function payLink(businessId) {
  return `https://t.me/${BOT_USERNAME}?start=pay_${businessId}`;
}
// конец файла payText.js
