/* Строки блока контактов на главной (клиентская часть) */
const T = {
  call: 'Позвонить',
  instagram: 'Instagram',
  map: 'Карта',
};

export function tc(key) {
  return T[key] || key;
}
// конец файла contacts.js
