/* Строки вкладки «Новости» (клиент). Использование: trn('empty'). */
const S = {
  empty: 'Пока нет новостей',
  emptyHint: 'Здесь появятся акции и объявления.',
  loading: 'Загрузка…',
  error: 'Не удалось загрузить новости. Попробуйте позже.',
  more: 'Подробнее',
  less: 'Свернуть',
  link: 'Открыть ссылку',
};

export function trn(key) {
  return S[key] || key;
}

/* 12 декабря 2026 */
export function newsDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch (e) {
    return '';
  }
}

export const NEWS_CUT = 140;

/* Обрезка по границе слова; короткий текст возвращается как есть. */
export function newsShort(text) {
  const s = (text || '').trim();
  if (s.length <= NEWS_CUT) return s;
  const cut = s.slice(0, NEWS_CUT);
  const sp = cut.lastIndexOf(' ');
  return (sp > 80 ? cut.slice(0, sp) : cut).trimEnd() + '…';
}

// конец файла i18n/news.js
