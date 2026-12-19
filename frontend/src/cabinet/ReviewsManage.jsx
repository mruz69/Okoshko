import React, { useCallback, useEffect, useState } from 'react';
import { Spinner, Notice, Btn, Badge } from './ui';
import { errMsg } from './moreText';
import { trc, avgRu } from './reviewsText';

function errTxt(e) {
  const code = e && (e.code || e.message);
  if (code === 'review_not_found') return trc('notFound');
  return errMsg(e);
}

function dateText(iso, tz) {
  try {
    return new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: tz });
  } catch (e) {
    return '';
  }
}

export default function ReviewsManage({ ctx }) {
  const tz = ctx.business.timezone;
  const [state, setState] = useState({ loading: true, error: null, data: null });
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState(null);

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await ctx.call('reviews_list', { limit: 50 });
      setState({ loading: false, error: null, data });
    } catch (e) {
      setState({ loading: false, error: errTxt(e), data: null });
    }
  }, [ctx.business.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    load();
  }, [load]);

  async function toggle(item) {
    if (busyId) return;
    setBusyId(item.id);
    setActionError(null);
    try {
      const r = await ctx.call(item.status === 'hidden' ? 'review_show' : 'review_hide', { id: item.id });
      setState((s) => ({
        ...s,
        data: {
          ...s.data,
          rating_avg: r.rating_avg,
          rating_count: r.rating_count,
          items: s.data.items.map((x) => (x.id === item.id ? { ...x, status: r.status } : x)),
        },
      }));
    } catch (e) {
      setActionError(errTxt(e));
      if (e && (e.code || e.message) === 'review_not_found') load();
    }
    setBusyId(null);
  }

  if (state.loading && !state.data) return <Spinner />;
  if (state.error) {
    return (
      <div className="space-y-3">
        <Notice kind="error">{state.error}</Notice>
        <Btn className="w-full" onClick={load}>
          Повторить
        </Btn>
      </div>
    );
  }

  const d = state.data;
  if (!d.allowed) {
    return (
      <div className="space-y-3">
        <h1 className="text-lg font-semibold">{trc('title')}</h1>
        <Notice kind="warn">{trc('locked')}</Notice>
      </div>
    );
  }

  const items = d.items || [];

  return (
    <div className="slotly-owner-screen space-y-4">
      <h1 className="text-lg font-semibold">{trc('title')}</h1>
      <Notice>{trc('intro')}</Notice>

      <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
        <div className="text-lg font-semibold">
          {Number(d.rating_count) > 0 ? '⭐ ' + avgRu(d.rating_avg) : trc('rating') + ': —'}
        </div>
        <div className="text-sm text-slate-500">{trc('count', { n: d.rating_count || 0 })}</div>
      </div>

      {actionError ? <Notice kind="error">{actionError}</Notice> : null}

      {items.length === 0 ? <Notice>{trc('empty')}</Notice> : null}

      <div className="space-y-3">
        {items.map((x) => (
          <div key={x.id} className={'space-y-2 rounded-xl border p-3 ' + (x.status === 'hidden' ? 'border-amber-300' : 'border-slate-200')}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium text-slate-900">{x.author_name}</span>
                {x.status === 'hidden' ? <Badge tone="amber">{trc('hidden')}</Badge> : null}
              </div>
              <span className="text-sm">{'⭐'.repeat(Number(x.rating) || 0)}</span>
            </div>
            {x.text ? <p className="whitespace-pre-line break-words text-sm text-slate-700">{x.text}</p> : null}
            <div className="text-xs text-slate-500">
              {dateText(x.created_at, tz)}
              {x.edited ? ' · ' + trc('edited') : ''}
            </div>
            <Btn variant="secondary" className="w-full" onClick={() => toggle(x)}>
              {x.status === 'hidden' ? trc('show') : trc('hide')}
            </Btn>
          </div>
        ))}
      </div>

      {Number(d.total) > items.length ? (
        <div className="text-center text-xs text-slate-500">{trc('shown', { n: items.length, m: d.total })}</div>
      ) : null}
    </div>
  );
}
// конец файла ReviewsManage.jsx
