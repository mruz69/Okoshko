/* Строки вкладок и главной страницы клиента. Использование: th('home.go'). */
const S = {
  'tab.home': 'Главная',
  'tab.services': 'Услуги',
  'tab.reviews': 'Отзывы',
  'tab.news': 'Новости',
  'tab.bookings': 'Мои записи',
  'home.about': 'О нас',
  'home.team': 'Специалисты',
  'home.go': 'Перейти к услугам',
  'home.next': 'Ближайшая запись',
  'home.all': 'Все мои записи',
  'home.st.pending': 'Ожидает подтверждения',
  'home.st.confirmed': 'Подтверждена',
};

export function th(key) {
  return S[key] !== undefined ? S[key] : key;
}

/* Дата и время записи в часовом поясе бизнеса, например «пт, 12 декабря, 15:30». */
export function fmtWhen(iso, tz) {
  const opts = { weekday: 'short', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' };
  try {
    return new Intl.DateTimeFormat('ru-RU', { ...opts, timeZone: tz || undefined }).format(new Date(iso));
  } catch (e) {
    return new Intl.DateTimeFormat('ru-RU', opts).format(new Date(iso));
  }
}
// конец файла home.js
