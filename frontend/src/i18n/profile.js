/* Строки блокировки данных клиента. Использование: tl('locked'). */
const S = {
  locked: 'Данные сохранены. Чтобы изменить, напишите мастеру',
};

export function tl(key) {
  return S[key] !== undefined ? S[key] : key;
}
// конец файла profile.js
