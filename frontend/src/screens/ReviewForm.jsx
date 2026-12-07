import { useEffect, useState } from 'react';
import WebApp from '@twa-dev/sdk';
import { api } from '../lib/api.js';
import { Notice, Spinner, errorText } from '../components/ui.jsx';
import { trv, reviewError } from '../i18n/reviews.js';

function haptic() {
  try {
    WebApp.HapticFeedback.notificationOccurred('success');
  } catch (e) {
    /* вибрация необязательна */
  }
}

export default function ReviewForm({ bookingId, onDone, onCancel }) {
  const [ctx, setCtx] = useState({ loading: true, error: null, data: null });
  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);

  useEffect(() => {
    api('review_context', { booking_id: bookingId }).then((r) => {
      if (r.ok) {
        const ex = r.data && r.data.existing;
        if (ex) {
          setRating(Number(ex.rating) || 0);
          setText(ex.text || '');
        }
        setCtx({ loading: false, error: null, data: r.data });
      } else {
        setCtx({ loading: false, error: r.error || 'generic', data: null });
      }
    });
  }, [bookingId]);

  async function send() {
    if (rating < 1 || busy) return;
    setBusy(true);
    setErr(null);
    const r = await api('submit_review', { booking_id: bookingId, rating, text });
    setBusy(false);
    if (r.ok) {
      haptic();
      onDone(r.data || {});
    } else {
      setErr(r.error || 'generic');
    }
  }

  if (ctx.loading) return <Spinner />;
  if (ctx.error) {
    return (
      <div className="space-y-3">
        <Notice tone="error" text={reviewError(ctx.error) || errorText(ctx.error)} />
        <button type="button" onClick={onCancel} className="w-full rounded-xl border border-gray-200 bg-white py-3 font-medium">
          {trv('back')}
        </button>
      </div>
    );
  }

  const existing = ctx.data && ctx.data.existing;

  return (
    <div className="space-y-4">
      <div>
        <div className="text-lg font-bold">{ctx.data.business_name}</div>
        <div className="text-gray-500 text-sm">{trv('formTitle')}</div>
      </div>
      {existing && existing.status === 'hidden' ? <Notice tone="warn" text={trv('hidden')} /> : null}
      <div>
        <div className="text-sm text-gray-500 mb-1">{trv('formHint')}</div>
        <div className="flex gap-1" data-testid="stars">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              aria-label={String(n)}
              className={'text-4xl leading-none p-1 ' + (n <= rating ? 'text-amber-500' : 'text-gray-300')}
            >
              {n <= rating ? '★' : '☆'}
            </button>
          ))}
        </div>
      </div>
      <label className="block">
        <span className="text-sm text-gray-500">{trv('textLabel')}</span>
        <textarea
          value={text}
          maxLength={1000}
          rows={4}
          onChange={(e) => setText(e.target.value)}
          placeholder={trv('textPlaceholder')}
          className="mt-1 w-full rounded-xl border border-gray-200 bg-white p-3 text-base"
        />
      </label>
      {err ? <Notice tone="error" text={reviewError(err) || errorText(err)} /> : null}
      <button
        type="button"
        disabled={rating < 1 || busy}
        onClick={send}
        className="w-full rounded-xl bg-blue-600 text-white py-3 font-medium disabled:opacity-40"
      >
        {busy ? trv('sending') : existing ? trv('save') : trv('send')}
      </button>
      <button type="button" onClick={onCancel} className="w-full rounded-xl border border-gray-200 bg-white py-3 font-medium">
        {trv('back')}
      </button>
    </div>
  );
}
// конец файла ReviewForm.jsx
