import { th, fmtWhen } from '../i18n/home.js';
import ProfileHeader, { ProfileLinks } from './ProfileHeader.jsx';

/* Главная: название, описание, специалисты, кнопка к услугам, ближайшая запись.
   Экран чисто показывающий: данные приходят из App.jsx.
   business: ответ public_business; extra: ответ public_extra;
   nextBooking: ближайшая запись из my_bookings или null. */
export default function Home({ business, extra, nextBooking, onServices, onBookings }) {
  const about = extra && extra.about;
  const staff = (extra && extra.staff) || [];
  const emoji = business && business.theme && business.theme.emoji;
  const profile = (extra && extra.profile) || {};

  return (
    <div className="px-4 pt-6 pb-4 space-y-4">
      <ProfileHeader name={business && business.name} emoji={emoji} profile={profile} />
      <ProfileLinks profile={profile} />

      {about ? (
        <section className="rounded-2xl bg-white border border-gray-200 p-4">
          <h2 className="text-sm font-medium text-gray-500 mb-1">{th('home.about')}</h2>
          <p className="text-gray-900 whitespace-pre-line">{about}</p>
        </section>
      ) : null}

      {staff.length > 1 ? (
        <section className="rounded-2xl bg-white border border-gray-200 p-4">
          <h2 className="text-sm font-medium text-gray-500 mb-1">{th('home.team')}</h2>
          <ul className="text-gray-900 space-y-1">
            {staff.map((s, i) => (
              <li key={i}>{s.name}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <button
        type="button"
        onClick={onServices}
        className="w-full rounded-xl bg-blue-600 text-white py-3 font-medium"
      >
        {th('home.go')}
      </button>

      {nextBooking ? (
        <section className="rounded-2xl bg-white border border-gray-200 p-4">
          <h2 className="text-sm font-medium text-gray-500 mb-1">{th('home.next')}</h2>
          <div className="text-gray-900 font-medium">
            {fmtWhen(nextBooking.starts_at, nextBooking.timezone)}
          </div>
          {nextBooking.items && nextBooking.items.length ? (
            <div className="text-gray-500 text-sm">{nextBooking.items.join(', ')}</div>
          ) : null}
          <div className="text-gray-500 text-sm">{th('home.st.' + nextBooking.status)}</div>
          <button type="button" onClick={onBookings} className="mt-2 text-blue-600 text-sm font-medium">
            {th('home.all')}
          </button>
        </section>
      ) : null}
    </div>
  );
}
// конец файла Home.jsx
