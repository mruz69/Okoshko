/* Подписи пресета с падежами и родами.
   В базе (businesses.terminology) хранится только именительный падеж: «Мастер», «Сеанс».
   Здесь лежат остальные формы для известных слов. Для незнакомого слова
   (если подпись когда-нибудь введут вручную) берётся нейтральное «специалист» / «запись» / «клиент»,
   чтобы фраза осталась грамматически верной. */

/* исполнитель: родительный (кого), дательный (кому), творительный (с кем) */
const STAFF = {
  мастер: ['мастера', 'мастеру', 'мастером'],
  специалист: ['специалиста', 'специалисту', 'специалистом'],
  преподаватель: ['преподавателя', 'преподавателю', 'преподавателем'],
  фотограф: ['фотографа', 'фотографу', 'фотографом'],
  тренер: ['тренера', 'тренеру', 'тренером'],
  хозяин: ['хозяина', 'хозяину', 'хозяином'],
};

/* клиент: родительный, родительный множественного, именительный множественного */
const CLIENT = {
  клиент: ['клиента', 'клиентов', 'клиенты'],
  гость: ['гостя', 'гостей', 'гости'],
  ученик: ['ученика', 'учеников', 'ученики'],
  'владелец питомца': ['владельца питомца', 'владельцев питомцев', 'владельцы питомцев'],
};

/* запись: винительный, родительный множественного, «этот/эта/это …»,
   «другой/другим … » (творительный), род (f, m, n) */
const BOOKING = {
  запись: ['запись', 'записей', 'эту запись', 'другой записью', 'f'],
  сеанс: ['сеанс', 'сеансов', 'этот сеанс', 'другим сеансом', 'm'],
  занятие: ['занятие', 'занятий', 'это занятие', 'другим занятием', 'n'],
  сессия: ['сессию', 'сессий', 'эту сессию', 'другой сессией', 'f'],
  съемка: ['съёмку', 'съёмок', 'эту съёмку', 'другой съёмкой', 'f'],
  тренировка: ['тренировку', 'тренировок', 'эту тренировку', 'другой тренировкой', 'f'],
  прием: ['приём', 'приёмов', 'этот приём', 'другим приёмом', 'm'],
  бронь: ['бронь', 'броней', 'эту бронь', 'другой бронью', 'f'],
};

/* слова, которые согласуются с родом записи */
const BY_GENDER = {
  f: { confirmed: 'подтверждена', completed: 'завершена', cancelled: 'отменена', found: 'найдена', fresh: 'новая' },
  m: { confirmed: 'подтверждён', completed: 'завершён', cancelled: 'отменён', found: 'найден', fresh: 'новый' },
  n: { confirmed: 'подтверждено', completed: 'завершено', cancelled: 'отменено', found: 'найдено', fresh: 'новое' },
};

function key(word) {
  return String(word || '').trim().toLowerCase().replace(/ё/g, 'е');
}

function cap(word) {
  const s = String(word || '');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/* Для подписей на вкладках и кнопках: длинное слово заменяем коротким. */
function short(word, fallback) {
  return String(word).length > 11 ? fallback : word;
}

export function termForms(terminology) {
  const tm = terminology || {};
  const staffKnown = STAFF[key(tm.staff || 'Мастер')];
  const clientKnown = CLIENT[key(tm.client || 'Клиент')];
  const bookingKnown = BOOKING[key(tm.booking || 'Запись')];
  /* Незнакомое слово заменяем нейтральным целиком, чтобы падежи и роды не путались. */
  const staff = staffKnown ? String(tm.staff || 'Мастер').trim() : 'Специалист';
  const client = clientKnown ? String(tm.client || 'Клиент').trim() : 'Клиент';
  const booking = bookingKnown ? String(tm.booking || 'Запись').trim() : 'Запись';
  const sf = staffKnown || STAFF['специалист'];
  const cf = clientKnown || CLIENT['клиент'];
  const bf = bookingKnown || BOOKING['запись'];
  const ins = sf[2];
  const g = BY_GENDER[bf[4]];
  const bookingPlural = bookingKnown
    ? String(tm.booking_plural || 'Записи').trim().toLowerCase()
    : 'записи';
  const clientPlural = cf[2];
  return {
    staff: staff.toLowerCase(),
    staff_gen: sf[0],
    staff_dat: sf[1],
    staff_ins: ins,
    with_staff: (ins.charAt(0) === 'с' ? 'со ' : 'с ') + ins,
    staff_plural: String(tm.staff_plural || 'Мастера').trim().toLowerCase(),
    client: client.toLowerCase(),
    client_cap: cap(client),
    client_gen: cf[0],
    client_gen_pl: cf[1],
    client_gen_pl_cap: cap(cf[1]),
    client_plural: clientPlural,
    client_tab: cap(short(clientPlural, 'клиенты')),
    client_short_cap: cap(short(client.toLowerCase(), 'клиент')),
    booking: booking.toLowerCase(),
    booking_cap: cap(booking),
    booking_plural: bookingPlural,
    booking_tab: cap(short(bookingPlural, 'записи')),
    booking_acc: bf[0],
    booking_plural_gen: bf[1],
    booking_this: bf[2],
    booking_this_cap: cap(bf[2]),
    booking_other_ins: bf[3],
    booking_new_cap: cap(g.fresh) + ' ' + booking.toLowerCase(),
    booking_found: g.found,
    booking_cancelled: g.cancelled,
    booking_confirmed_cap: cap(g.confirmed),
    booking_completed_cap: cap(g.completed),
    booking_cancelled_cap: cap(g.cancelled),
  };
}
// конец файла terms.js
