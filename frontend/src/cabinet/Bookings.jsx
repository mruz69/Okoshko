import React, { useCallback, useEffect, useState } from 'react';
import { t, errorText, fmtDate, money } from './lib';
import { Spinner, Notice, Btn, Badge } from './ui';
import BookingSheet, { ManualBooking, statusTone } from './BookingSheet';

export function BookingRow({ b, cur, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group block w-full rounded-2xl border border-slate-200/90 bg-white p-3.5 text-left shadow-sm shadow-slate-950/[0.025] transition-all duration-150 hover:-translate-y-px hover:border-slate-300 hover:shadow-md hover:shadow-slate-950/[0.05] active:translate-y-0 active:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="font-semibold leading-5 tracking-tight text-slate-900">
            {b.start}–{b.end} <span className="px-0.5 text-slate-300">·</span> {b.client_name || t('booking.noName')}
          </div>
          <div className="mt-1 truncate text-sm leading-5 text-slate-500">
            {b.items && b.items.length ? b.items.map((i) => i.title).join(', ') : t('booking.custom')}
          </div>
        </div>
        <div className="shrink-0 text-right text-sm font-semibold tabular-nums text-slate-800">{money(b.total_price, cur)}</div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-2.5">
        <Badge tone={statusTone[b.status] || 'slate'}>{t('status.' + b.status)}</Badge>
        <Badge>{t('source.' + b.source)}</Badge>
        {b.confirmed && <Badge tone="green">{t('booking.clientConfirmed')}</Badge>}
        {b.delay_minutes ? <Badge tone="amber">{t('booking.delay', { n: b.delay_minutes })}</Badge> : null}
      </div>
    </button>
  );
}

export default function Bookings({ ctx, today }) {
  const [scope, setScope] = useState('upcoming');
  const [list, setList] = useState(null);
  const [err, setErr] = useState('');
  const [open, setOpen] = useState(null);
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    setErr('');
    try {
      const r = await ctx.call('bookings_list', { scope });
      setList(scope === 'history' ? [...r.bookings].reverse() : r.bookings);
    } catch (e) {
      setErr(errorText(e));
      setList([]);
    }
  }, [scope]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setList(null);
    load();
  }, [load]);

  const groups = [];
  (list || []).forEach((b) => {
    const g = groups[groups.length - 1];
    if (g && g.date === b.date) g.items.push(b);
    else groups.push({ date: b.date, items: [b] });
  });

  return (
    <div className="slotly-owner-screen space-y-4">
      <div className="flex items-center gap-2">
        <div className="flex min-h-11 flex-1 rounded-xl border border-slate-200 bg-slate-100/80 p-1 text-sm" role="group" aria-label={t('bookings.scope.upcoming')}>
          {['upcoming', 'history'].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setScope(s)}
              aria-pressed={scope === s}
              className={`min-h-9 flex-1 rounded-lg px-2 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 ${scope === s ? 'bg-white font-semibold text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
            >
              {t('bookings.scope.' + s)}
            </button>
          ))}
        </div>
        <Btn onClick={() => setAdding(true)} className="shrink-0">{t('bookings.add')}</Btn>
      </div>

      {err && <Notice kind="error">{err}</Notice>}
      {list === null && <Spinner />}
      {list && list.length === 0 && !err && <p className="rounded-2xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-500">{t('bookings.empty.' + scope)}</p>}
      {groups.map((g) => (
        <div key={g.date} className="space-y-2.5">
          <div className="flex items-center gap-2 px-1 pt-1 text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">
            <span>{g.date === today ? t('common.today') + ', ' : ''}{fmtDate(g.date)}</span>
            <span className="h-px flex-1 bg-slate-200/80" />
            <span className="font-medium tabular-nums text-slate-400">{g.items.length}</span>
          </div>
          <div className="space-y-2">{g.items.map((b) => (
            <BookingRow key={b.id} b={b} cur={ctx.business.currency} onClick={() => setOpen(b)} />
          ))}</div>
        </div>
      ))}

      {open && <BookingSheet booking={open} ctx={ctx} onClose={() => setOpen(null)} onChanged={load} />}
      {adding && <ManualBooking ctx={ctx} date={today} onClose={() => setAdding(false)} onDone={load} />}
    </div>
  );
}
// конец файла Bookings.jsx
