const T = {
  expired: 'Pro закончился, доступны базовые возможности.',
  restore: 'Вернуть Pro',
  payLater: 'Оплата Pro появится в ближайших обновлениях. Ваши данные сохранены.',
};

function daysWord(n) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return 'остался ' + n + ' день';
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'осталось ' + n + ' дня';
  return 'осталось ' + n + ' дней';
}

/* null: срока нет; {expired:true}; {expired:false, days, dateText} */
export function planLife(plan, expiresAt) {
  if (!expiresAt) return null;
  const end = new Date(expiresAt);
  if (isNaN(end.getTime())) return null;
  const ms = end.getTime() - Date.now();
  if (ms <= 0) return { expired: true };
  if (plan === 'free') return null;
  const days = Math.max(1, Math.ceil(ms / 86400000));
  const opts = { day: 'numeric', month: 'long' };
  if (end.getFullYear() !== new Date().getFullYear()) opts.year = 'numeric';
  return { expired: false, days, dateText: end.toLocaleDateString('ru', opts) };
}

export function tpl(key, life) {
  if (key === 'active') return 'Pro до ' + life.dateText + ', ' + daysWord(life.days);
  return T[key] || key;
}
// конец файла planLifeText.js
