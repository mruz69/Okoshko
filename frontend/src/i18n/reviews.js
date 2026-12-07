const S = {
  tab: 'Отзывы',
  none: 'Пока нет отзывов. Оставить отзыв можно после визита.',
  rate: '⭐ Оценить сервис',
  edit: '✏️ Изменить отзыв',
  mine: 'Ваш отзыв',
  edited: 'изменён',
  del: 'Удалить мой отзыв',
  delAsk: 'Удалить ваш отзыв? Это действие нельзя отменить.',
  formTitle: 'Как всё прошло?',
  formHint: 'Оцените сервис от 1 до 5',
  textLabel: 'Комментарий (по желанию)',
  textPlaceholder: 'Расскажите, что понравилось',
  send: 'Отправить',
  save: 'Сохранить изменения',
  sending: 'Отправляем…',
  back: 'Назад',
  thanks: 'Спасибо за отзыв!',
  saved: 'Отзыв обновлён',
  deleted: 'Отзыв удалён',
  hidden: 'Ваш отзыв скрыт владельцем и не виден другим. Правки сохранятся.',
  retry: 'Повторить',
};

const E = {
  review_not_allowed: 'Оставить отзыв по этой записи нельзя.',
  review_rating_required: 'Выберите оценку от 1 до 5.',
  review_text_too_long: 'Комментарий слишком длинный (до 1000 знаков).',
};

export function trv(key) {
  return S[key] || key;
}

export function reviewError(code) {
  return E[code] || null;
}

export function reviewsCount(n) {
  const a = Math.abs(Number(n)) % 100;
  const b = a % 10;
  let w = 'отзывов';
  if (a < 11 || a > 14) {
    if (b === 1) w = 'отзыв';
    else if (b >= 2 && b <= 4) w = 'отзыва';
  }
  return n + ' ' + w;
}

export function avgText(x) {
  return String(x).replace('.', ',');
}
// конец файла reviews.js
