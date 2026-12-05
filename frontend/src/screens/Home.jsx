import { t } from '../i18n/index.js';
import { brandEmoji } from '../lib/brand.js';
import { fullDateLabel } from '../lib/format.js';
import { Button } from '../components/ui.jsx';

/* Главная страница бизнеса: название, описание, кто принимает,
   ближайшая запись клиента и кнопка перехода к услугам. */
export default function Home({ business, nextBooking, onServices, onBookings }) {
  const emoji = brandEmoji(business.theme);
  const about = String(business.about || '').trim();
  const names = (business.staff || []).map((s) => s.name).filter(Boolean);
  const items = nextBooking && Array.isArray(nextBooking.items) ? nextBooking.items : [];

  return (
    <div className="space-y-4" data-testid="home">
      <div>
        <h1 className="text-2xl font-bold">{(emoji ? emoji + ' ' : '') + business.name}</h1>
        {names.length > 0 ? <div className="text-sm text-gray-500 mt-1">{names.join(', ')}</div> : null}
      </div>

      {about ? (
        <div className="rounded-xl border border-gray-200 bg-white p-4 text-sm whitespace-pre-line" data-testid="home-about">
          {about}
        </div>
      ) : null}

      {nextBooking ? (
        <div className="rounded-xl border border-gray-200 bg-white p-4 text-sm space-y-1" data-testid="home-next">
          <div className="text-gray-500">{t('home.next')}</div>
          <div className="font-medium">{fullDateLabel(nextBooking.starts_at, nextBooking.timezone)}</div>
          {items.length > 0 ? <div className="text-gray-700">{items.join(', ')}</div> : null}
          <button onClick={onBookings} className="text-blue-600 pt-1" data-testid="home-all-bookings">
            {t('home.allBookings')}
          </button>
        </div>
      ) : null}

      <Button onClick={onServices} testId="home-to-services">
        {t('home.toServices')}
      </Button>
    </div>
  );
}
// конец файла Home.jsx
