import { useMemo, useState } from 'react';
import { t } from '../i18n/index.js';
import { dayLabel, groupSlotsByDay } from '../lib/format.js';
import { Notice, Spinner, Button, BackLink, errorText } from '../components/ui.jsx';

export default function Slots({ business, state, notice, onPick, onBack, onRetry }) {
  const days = useMemo(() => groupSlotsByDay(state.slots, business.timezone), [state.slots, business.timezone]);
  const [dayKeyChosen, setDayKeyChosen] = useState(null);
  const current = days.find((d) => d.key === dayKeyChosen) || days[0];

  return (
    <div className="slotly-flow slotly-slots space-y-4">
      <BackLink onBack={onBack} />
      <div className="slotly-flow-heading"><p className="slotly-eyebrow">ШАГ 2 · ВЫБОР ВРЕМЕНИ</p><h2 className="slotly-section-title">{t('slots.title')}</h2><p className="slotly-muted text-sm mt-1">Подберите удобный день и свободное время</p></div>
      {notice ? <div className="mb-3"><Notice tone="warn" text={t('slots.taken')} /></div> : null}

      {state.loading ? <Spinner /> : null}

      {!state.loading && state.error ? (
        <div className="space-y-3">
          <Notice tone="error" text={errorText(state.error)} />
          <Button variant="secondary" onClick={onRetry}>{t('nav.retry')}</Button>
        </div>
      ) : null}

      {!state.loading && !state.error && days.length === 0 ? <Notice text={t('slots.empty')} /> : null}

      {!state.loading && !state.error && days.length > 0 ? (
        <div>
          <div className="flex gap-2 overflow-x-auto pb-2" data-testid="days">
            {days.map((d) => (
              <button
                key={d.key}
                onClick={() => setDayKeyChosen(d.key)}
                data-testid={'day-' + d.key}
                className={
                  'slotly-day-chip whitespace-nowrap rounded-xl border px-3 py-2 text-sm ' +
                  (current && current.key === d.key
                    ? 'is-active'
                    : 'border-gray-200 bg-white')
                }
              >
                {dayLabel(d.key)}
              </button>
            ))}
          </div>

          <div className="slotly-time-grid grid grid-cols-3 sm:grid-cols-4 gap-2 mt-3" data-testid="times">
            {current.times.map((s) => (
              <button
                key={s.start}
                onClick={() => onPick(s)}
                data-testid={'time-' + s.start}
                className="slotly-time-chip rounded-xl border py-3 text-sm font-semibold"
              >
                {s.label}
              </button>
            ))}
          </div>

          <p className="text-xs text-gray-400 mt-4">
            {t('slots.timeNote')} {business.timezone}
          </p>
        </div>
      ) : null}
    </div>
  );
}
