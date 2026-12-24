import { t } from '../i18n/index.js';
import { formatMoney, fullDateLabel } from '../lib/format.js';
import { Notice, Spinner, Button, errorText } from '../components/ui.jsx';
import { tr } from '../i18n/reschedule.js';

export default function MyBookings({ state, onCancel, onReload, onReschedule }) {
  return (
    <div className="slotly-flow slotly-bookings space-y-4">
      <div className="slotly-flow-heading"><p className="slotly-eyebrow">ВАШИ ВИЗИТЫ</p><h2 className="slotly-section-title">{t('bookings.title')}</h2></div>

      {state.loading ? <Spinner /> : null}

      {!state.loading && state.error ? (
        <div className="space-y-3">
          <Notice tone="error" text={errorText(state.error)} />
          <Button variant="secondary" onClick={onReload}>{t('nav.retry')}</Button>
        </div>
      ) : null}

      {!state.loading && !state.error && state.bookings.length === 0 ? <Notice text={t('bookings.empty')} /> : null}

      <div className="space-y-3">
        {!state.loading && !state.error
          ? state.bookings.map((b) => (
              <div key={b.id} className="slotly-booking-card rounded-2xl border p-4" data-testid={'booking-' + b.id}>
                <div className="flex justify-between gap-3">
                  <span className="font-medium">{b.business_name}</span>
                  <span className="slotly-booking-status text-xs rounded-full px-2 py-1 h-fit">{t('status_names.' + b.status)}</span>
                </div>
                <div className="text-sm mt-1">{fullDateLabel(b.starts_at, b.timezone)}</div>
                <div className="text-sm text-gray-500">{(b.items || []).join(', ')}</div>
                <div className="text-sm font-medium mt-1">{formatMoney(b.total_price, b.currency)}</div>
                <div className="mt-2 flex gap-2">
                  {onReschedule && b.can_reschedule ? (
                    <Button variant="secondary" onClick={() => onReschedule(b)} testId={'resched-' + b.id}>
                      {tr('btn')}
                    </Button>
                  ) : null}
                  {/* Backward-compatible until the additive my_bookings migration is deployed. */}
                  {onCancel && b.can_cancel !== false ? (
                    <Button variant="secondary" onClick={() => onCancel(b)} testId={'cancel-' + b.id}>
                      {t('bookings.cancel')}
                    </Button>
                  ) : null}
                </div>
              </div>
            ))
          : null}
      </div>
    </div>
  );
}
