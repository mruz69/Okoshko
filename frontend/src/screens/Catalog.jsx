import { useState } from 'react';
import { t } from '../i18n/index.js';
import { formatMoney, formatDuration, plural, cartTotals } from '../lib/format.js';
import { Notice, Button } from '../components/ui.jsx';
import { safeImageUrl } from '../lib/safeUrl.js';
import Icon from '../components/Icon.jsx';

function ServiceImage({ url }) {
  const [failed, setFailed] = useState(false);
  const image = safeImageUrl(url);
  if (!image || failed) return <div className="slotly-service-image slotly-service-placeholder"><Icon name="sparkles" size={23} /></div>;
  return <img src={image} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="slotly-service-image" />;
}

export default function Catalog({ business, selected, onToggle, onNext }) {
  const services = business.services || [];
  const totals = cartTotals(services, selected);

  if (business.booking_mode === 'stay') return <Notice text={t('catalog.stay')} />;
  if (services.length === 0) return <Notice text={t('catalog.empty')} />;

  return (
    <div className="slotly-catalog pb-28">
      <div className="slotly-catalog-heading">
        <p className="slotly-eyebrow">SLOTLY · УХОД И ВПЕЧАТЛЕНИЯ</p>
        <h2 className="slotly-section-title">{t('catalog.title')}</h2>
        <p className="slotly-muted text-sm">Выберите то, что подходит именно вам</p>
      </div>
      <div className="space-y-3">
        {services.map((s) => {
          const on = selected.includes(s.id);
          return (
            <button
              key={s.id}
              onClick={() => onToggle(s.id)}
              data-testid={'service-' + s.id}
              aria-pressed={on}
              className={'slotly-service-card ' + (on ? 'is-selected' : '')}
            >
              <ServiceImage url={s.image_url} />
              <span className="slotly-service-copy">
                <span className="slotly-service-title">{s.title}</span>
                {s.description ? <span className="slotly-service-description">{s.description}</span> : null}
                <span className="slotly-service-duration">{formatDuration(s.duration_minutes)}{on ? ' · ' + t('catalog.added') : ''}</span>
              </span>
              <span className="slotly-service-price">
                <span>{formatMoney(s.price, business.currency)}</span>
                <Icon name={on ? 'check' : 'chevron-right'} size={17} />
              </span>
            </button>
          );
        })}
      </div>

      {totals.count > 0 ? (
        <div className="slotly-cart-bar" data-testid="cart-bar">
          <div className="max-w-md mx-auto flex items-center justify-between gap-3">
            <div className="text-sm">
              <div className="font-semibold" data-testid="cart-count">
                {totals.count} {plural(totals.count, [t('catalog.one'), t('catalog.few'), t('catalog.many')])}
              </div>
              <div className="slotly-muted" data-testid="cart-sum">
                {formatDuration(totals.minutes)} · {formatMoney(totals.price, business.currency)}
              </div>
            </div>
            <div className="w-44">
              <Button onClick={onNext} testId="next">{t('catalog.next')}</Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
