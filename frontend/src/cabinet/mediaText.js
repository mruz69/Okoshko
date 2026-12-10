/* Строки загрузки логотипа и обложки (кабинет) */
const T = {
  title: 'Логотип и обложка',
  intro: 'Показываются в шапке главной страницы записи. Фото уменьшится автоматически, итоговый файл до 2 МБ. Логотип лучше квадратный, обложка широкая.',
  logo: 'Логотип',
  cover: 'Обложка',
  choose: 'Выбрать файл',
  replace: 'Заменить',
  remove: 'Удалить',
  uploading: 'Загружаем…',
  retry: 'Повторить',
  'err.image_too_large': 'Файл слишком большой. Выберите картинку поменьше.',
  'err.bad_image': 'Не удалось прочитать картинку. Подойдут JPEG, PNG или WebP.',
  'err.feature_locked': 'Логотип и обложка доступны на тарифе Pro.',
  'err.forbidden': 'Нет доступа.',
  'err.unauthorized': 'Сессия устарела. Закройте и откройте кабинет заново.',
  'err.network': 'Нет связи с сервером. Проверьте интернет и повторите.',
  'err.default': 'Не получилось загрузить. Попробуйте ещё раз.',
};

export function tmd(key) {
  return T[key] || key;
}

export function mediaErr(e) {
  const code = String((e && (e.code || e.message)) || '');
  return T['err.' + code] || T['err.default'];
}
// конец файла mediaText.js
