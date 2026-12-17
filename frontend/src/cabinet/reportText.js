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
  'ex.head': 'Расходы',
  'ex.add': 'Добавить расход',
  'ex.amount': 'Сумма',
  'ex.date': 'Дата',
  'ex.dateHint': 'Дата в пределах показанного месяца.',
  'ex.category': 'Категория',
  'ex.categoryHint': 'Например: аренда, материалы.',
  'ex.note': 'Комментарий',
  'ex.save': 'Сохранить',
  'ex.saving': 'Сохраняю…',
  'ex.cancel': 'Отмена',
  'ex.delete': 'Удалить',
  'ex.deleteAsk': 'Удалить этот расход?',
  'ex.deleteYes': 'Да, удалить',
  'ex.deleteNo': 'Нет',
  'ex.empty': 'Расходов за этот месяц нет.',
  'ex.total': 'Итого',
  'err.amount': 'Введите сумму больше нуля, например 150 или 99.50.',
  'err.date': 'Укажите дату.',
  'err.catLong': 'Категория: не больше 40 знаков.',
  'err.noteLong': 'Комментарий: не больше 300 знаков.',
  'err.notFound': 'Этот расход уже удалён.',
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

export function expenseErr(e) {
  const c = String((e && (e.code || e.error || e.message)) || '');
  if (c.indexOf('invalid_amount') !== -1) return S['err.amount'];
  if (c.indexOf('invalid_date') !== -1) return S['err.date'];
  if (c.indexOf('expense_category_too_long') !== -1) return S['err.catLong'];
  if (c.indexOf('expense_note_too_long') !== -1) return S['err.noteLong'];
  if (c.indexOf('expense_not_found') !== -1) return S['err.notFound'];
  if (c.indexOf('feature_locked') !== -1) return S.locked;
  return reportErr(e);
}

export function money(n, currency) {
  const v = Number(n || 0);
  const s = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 }).format(v);
  return currency ? s + ' ' + currency : s;
}
/* Процент с запятой: 92.9 -> "92,9%", 100 -> "100%" */
export function pct(n) {
  const v = Number(n);
  if (!isFinite(v)) return '—';
  return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 }).format(v) + '%';
}
// конец файла reportText.js
