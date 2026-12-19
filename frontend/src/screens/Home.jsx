import { th, fmtWhen } from '../i18n/home.js';
import ProfileHeader, { ProfileLinks } from './ProfileHeader.jsx';

export default function Home({ business, extra, nextBooking, onServices, onBookings }) {
  const about = extra && extra.about;
  const staff = (extra && extra.staff) || [];
  const emoji = business && business.theme && business.theme.emoji;
  const profile = (extra && extra.profile) || {};

  return (
    <div className="slotly-home px-4 pt-5 pb-5 space-y-6">
      <ProfileHeader name={business && business.name} emoji={emoji} profile={profile} />
      <div className="slotly-home-intro">
        <p className="slotly-eyebrow">SLOTLY · BEAUTY & CARE</p>
        <p className="slotly-tagline">Красота. Забота. Результат.</p>
      </div>
      <ProfileLinks profile={profile} />

      {about ? (
        <section className="slotly-editorial space-y-2">
          <h2 className="slotly-section-title">{th('home.about')}</h2>
          <p className="slotly-muted whitespace-pre-line">{about}</p>
        </section>
      ) : null}

      {staff.length > 1 ? (
        <section className="slotly-editorial space-y-3">
          <h2 className="slotly-section-title">{th('home.team')}</h2>
          <div className="slotly-team-list">
            {staff.map((s, i) => (
              <div className="slotly-team-person" key={s.id || s.name || i}>
                <span className="slotly-team-avatar" aria-hidden="true">{String(s.name || '?').trim().slice(0, 1).toUpperCase()}</span>
                <span>{s.name}</span>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="slotly-booking-promo">
        <div>
          <p className="slotly-eyebrow">ВАШЕ ВРЕМЯ ДЛЯ СЕБЯ</p>
          <h2>Выберите услугу<br />и удобное время</h2>
        </div>
        <button type="button" onClick={onServices} className="slotly-primary-cta">
          <span>{th('home.go')}</span><span aria-hidden="true">→</span>
        </button>
      </section>

      {nextBooking ? (
        <section className="slotly-next-booking">
          <div className="flex items-center justify-between gap-3">
            <h2 className="slotly-section-title">{th('home.next')}</h2>
            <span className="slotly-status-dot" aria-hidden="true" />
          </div>
          <div className="slotly-next-date">{fmtWhen(nextBooking.starts_at, nextBooking.timezone)}</div>
          {nextBooking.items && nextBooking.items.length ? (
            <div className="slotly-muted text-sm">{nextBooking.items.join(', ')}</div>
          ) : null}
          <div className="slotly-muted text-sm mt-1">{th('home.st.' + nextBooking.status)}</div>
          <button type="button" onClick={onBookings} className="slotly-text-link mt-3">{th('home.all')} →</button>
        </section>
      ) : null}
    </div>
  );
}
