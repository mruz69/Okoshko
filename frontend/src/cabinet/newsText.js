/* Строки экрана «Новости» в кабинете. Использование: tnw('menu.title'), newsErr(e). */
import { errorText } from './lib';

const S = {
  'menu.title': 'Новости',
  'menu.hint': 'Акции и объявления для клиентов',
  'head': 'Новости',
  'add': 'Добавить новость',
  'empty': 'Новостей пока нет. Добавьте первую: клиенты увидят её во вкладке «Новости».',
  'draft': 'Черновик',
  'published': 'Опубликовано',
  'newTitle': 'Новая новость',
  'editTitle': 'Изменить новость',
  'f.title': 'Заголовок',
  'f.body': 'Текст',
  'f.image': 'Изображение',
  'f.imageHint': 'Загрузите изображение с устройства. JPEG, PNG или WebP, до 2 МБ.',
  'f.imageSaveFirst': 'Сначала сохраните новость, затем можно добавить изображение.',
  'f.noImage': 'Изображение не выбрано',
  'f.uploadImage': 'Загрузить с устройства',
  'f.replaceImage': 'Заменить изображение',
  'f.removeImage': 'Удалить изображение',
  'f.uploading': 'Загружаем…',
  'f.link': 'Ссылка в новости',
  'f.urlHint': 'Начинается с https://. Можно оставить пустым.',
  'f.publish': 'Опубликовать (видно клиентам)',
  'save': 'Сохранить',
  'saving': 'Сохранение…',
  'savedPublished': 'Новость опубликована.',
  'savedDraft': 'Черновик сохранён.',
  'cancel': 'Отмена',
  'delete': 'Удалить',
  'deleteAsk': 'Удалить новость насовсем?',
  'deleteYes': 'Да, удалить',
  'deleteNo': 'Не удалять',
  'err.title': 'Введите заголовок.',
  'err.url': 'Ссылка должна начинаться с https://',
  'err.post_title_too_long': 'Заголовок длиннее 120 знаков.',
  'err.post_text_too_long': 'Текст длиннее 5000 знаков.',
  'err.post_not_found': 'Новость не найдена. Обновите список.',
};

export function tnw(key) {
  return S[key] || key;
}

export function postDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
  } catch (e) {
    return '';
  }
}

const CODES = {
  title_required: 'err.title',
  invalid_url: 'err.url',
  post_title_too_long: 'err.post_title_too_long',
  post_text_too_long: 'err.post_text_too_long',
  post_not_found: 'err.post_not_found',
};

export function newsErr(e) {
  const code = e && (e.code || e.message);
  if (code && CODES[code]) return tnw(CODES[code]);
  return errorText(e);
}

// конец файла newsText.js
