import { useCallback, useEffect, useState } from 'react';
import WebApp from '@twa-dev/sdk';
import { api } from '../lib/api.js';
import { Notice, Spinner, errorText } from '../components/ui.jsx';
import { trv, reviewsCount, avgText } from '../i18n/reviews.js';
import ReviewForm from './ReviewForm.jsx';

function ask(message) {
  return new Promise((resolve) => {
    try {
      if (typeof WebApp.showConfirm === 'function') WebApp.showConfirm(message, (ok) => resolve(Boolean(ok)));
      else resolve(window.confirm(message));
    } catch (e) {
      resolve(false);
    }
  });
}

function dateText(iso, tz) {
  try {
    return new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: tz });
  } catch (e) {
    return '';
  }
}

export default function Reviews({ business, startBookingId, onStartUsed }) {
  const [state, setState] = useState({ loading: true, error: null, list: null, reviewable: null });
  const [formFor, setFormFor] = useState(startBookingId || null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (startBookingId && onStartUsed) onStartUsed();
  }, []);

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    const [a, b] = await Promise.all([
      api('review_list', { business_id: business.id, limit: 50 }),
      api('my_reviewable'),
    ]);
    if (!a.ok) {
      setState({ loading: false, error: a.error || 'generic', list: null, reviewable: null });
      return;
    }
    const items = b.ok && b.data && Array.isArray(b.data.items) ? b.data.items : [];
    setState({
      loading: false,
      error: null,
      list: a.data,
      reviewable: items.find((x) => x.business_id === business.id) || null,
    });
  }, [business.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function remove() {
    const ok = await ask(trv('delAsk'));
    if (!ok) return;
    const r = await api('delete_review', { business_id: business.id });
    if (r.ok) setToast(trv('deleted'));
    else setToast(errorText(r.error));
    load();
  }

  if (formFor) {
    return (
      <ReviewForm
        bookingId={formFor}
        onCancel={() => setFormFor(null)}
        onDone={(d) => {
          setFormFor(null);
          setToast(d && d.updated ? trv('saved') : trv('thanks'));
          load();
        }}
      />
    );
  }

  if (state.loading && !state.list) return <Spinner />;
  if (state.error) {
    return (
      <div className="space-y-3">
        <Notice tone="error" text={errorText(state.error)} />
        <button type="button" onClick={load} className="w-full rounded-xl border border-gray-200 bg-white py-3 font-medium">
          {trv('retry')}
        </button>
      </div>
    );
  }

  const list = state.list || { items: [], rating_count: 0, rating_avg: null };
  const rv = state.reviewable;

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-gray-200 bg-white p-3 flex items-center justify-between" data-testid="rating">
        <div className="text-lg font-bold">
          {Number(list.rating_count) > 0 ? '⭐ ' + avgText(list.rating_avg) : trv('tab')}
        </div>
        <div className="text-sm text-gray-500">
          {Number(list.rating_count) > 0 ? reviewsCount(list.rating_count) : ''}
        </div>
      </div>

      {toast ? <Notice text={toast} /> : null}

      {rv ? (
        <button
          type="button"
          onClick={() => setFormFor(rv.id)}
          className="w-full rounded-xl bg-blue-600 text-white py-3 font-medium"
        >
          {rv.has_review ? trv('edit') : trv('rate')}
        </button>
      ) : null}

      {(list.items || []).length === 0 ? <Notice text={trv('none')} /> : null}

      {(list.items || []).map((x) => (
        <div key={x.id} className="rounded-xl border border-gray-200 bg-white p-3 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <div className="font-medium">{x.author_name}</div>
            <div className="text-sm">{'⭐'.repeat(Number(x.rating) || 0)}</div>
          </div>
          {x.text ? <div className="text-sm whitespace-pre-line break-words">{x.text}</div> : null}
          <div className="text-xs text-gray-500">
            {dateText(x.created_at, business.timezone)}
            {x.edited ? ' · ' + trv('edited') : ''}
            {x.mine ? ' · ' + trv('mine') : ''}
          </div>
          {x.mine ? (
            <button type="button" onClick={remove} className="text-sm text-red-600 pt-1">
              {trv('del')}
            </button>
          ) : null}
        </div>
      ))}
    </div>
  );
}
// конец файла Reviews.jsx
