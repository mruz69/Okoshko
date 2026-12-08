import { errorText } from './lib';

const S = {
  tab: 'Отчёт',
  head: 'Отчёт',
  thisMonth: 'Этот месяц',
  prevMonth: 'Прошлый месяц',
  retry: 'Повторить',
  'm.visits': 'Посещения кабинета',
  'm.bookings': 'Записи',
  'm.attendance': 'Явка',
  'm.avg': 'Средний чек',
  'm.turnover': 'Оборот',
  'm.expenses': 'Расходы',
  'm.profit': 'Прибыль (расчёт)',
  'b.completed': 'Состоялось',
  'b.no_show': 'Неявка',
  'b.cancelled': 'Отменено',
  'b.open': 'Ещё впереди',
  noteAttendance:
    'Явка = состоялось ÷ (состоялось + неявка). Неявку отмечаете вы вручную: пока не отмечена, запись считается состоявшейся.',
  noteTurnover:
    'Оборот это сумма цен по состоявшимся записям, а не полученные деньги. Прибыль это расчёт: оборот минус внесённые расходы.',
  'rev.head': 'Последние отзывы за месяц',
  'rev.empty': 'За этот месяц отзывов нет.',
  'rev.count': 'Всего за месяц',
  'ch.days': 'Записи по дням',
  'ch.daysHint': 'без отменённых',
  'ch.status': 'Итоги записей за месяц',
  'ch.empty': 'Пока нет данных за этот месяц.',
  locked: 'Отчёты доступны в Pro.',
  lockedHint: 'Подключить Pro можно в разделе «Ещё» → «Тариф».',
  'err.generic': 'Не удалось загрузить отчёт.',
};

export function trp(key) {
  return S[key] || key;
}

const MONTHS = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
];

export function monthTitle(year, month) {
  return (MONTHS[month - 1] || '') + ' ' + year;
}

export function isLockedError(e) {
  const c = e && (e.code || e.error || e.message);
  return String(c || '').indexOf('feature_locked') !== -1;
}

export function reportErr(e) {
  try {
    return errorText(e) || S['err.generic'];
  } catch (x) {
    return S['err.generic'];
  }
}

export function money(n, currency) {
  const v = Number(n || 0);
  const s = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 }).format(v);
  return currency ? s + ' ' + currency : s;
}
// конец файла reportText.js
