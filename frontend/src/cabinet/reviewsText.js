/* Строки экрана «Отзывы» в кабинете. Отдельный маленький файл, чтобы не менять moreText.js. */
const ru = {
  'menu.title': 'Отзывы',
  'menu.hint': 'Отзывы клиентов: скрыть и показать',
  'title': 'Отзывы',
  'locked': 'Отзывы клиентов доступны на тарифе Pro.',
  'intro': 'Скрытый отзыв пропадает из вашей записи и из рейтинга. Его можно вернуть кнопкой «Показать». Удалить отзыв может только сам клиент.',
  'rating': 'Рейтинг',
  'count': 'Опубликовано: {n}',
  'empty': 'Пока нет отзывов. Запрос приходит клиенту через 2 часа после завершённого визита.',
  'hidden': 'Скрыт',
  'edited': 'изменён',
  'hide': 'Скрыть',
  'show': 'Показать',
  'shown': 'Показано {n} из {m}',
  'notFound': 'Отзыв не найден: возможно, клиент его уже удалил.',
};

export function trc(key, vars) {
  let s = ru[key];
  if (s === undefined) return key;
  if (vars) for (const k of Object.keys(vars)) s = s.split('{' + k + '}').join(String(vars[k]));
  return s;
}

export function avgRu(x) {
  return String(x).replace('.', ',');
}
// конец файла reviewsText.js
