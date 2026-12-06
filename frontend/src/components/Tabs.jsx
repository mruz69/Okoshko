import { th } from '../i18n/home.js';

const ICONS = { home: '🏠', services: '🗂️', reviews: '⭐', news: '📰', bookings: '📋' };
const ORDER = ['home', 'services', 'reviews', 'news', 'bookings'];

/* Какие вкладки показывать: отзывы и новости только когда сервер их включил. */
export function visibleTabs(extra) {
  return ORDER.filter(
    (k) =>
      (k !== 'reviews' || (extra && extra.reviews_available)) &&
      (k !== 'news' || (extra && extra.news_available))
  );
}

export default function Tabs({ tabs, active, onChange }) {
  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-20 flex border-t border-gray-200 bg-white"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      {tabs.map((k) => (
        <button
          key={k}
          type="button"
          onClick={() => onChange(k)}
          className={
            'flex-1 flex flex-col items-center gap-0.5 py-2 text-xs ' +
            (k === active ? 'text-blue-600 font-medium' : 'text-gray-500')
          }
        >
          <span className="text-xl leading-none">{ICONS[k]}</span>
          <span>{th('tab.' + k)}</span>
        </button>
      ))}
    </nav>
  );
}
// конец файла Tabs.jsx
