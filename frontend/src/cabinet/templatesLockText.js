const T = {
  intro: 'Свои тексты уведомлений доступны в Pro. Сейчас клиентам уходят стандартные тексты, они показаны ниже.',
};

export function tlk(key) {
  return T[key] || key;
}
// конец файла templatesLockText.js
