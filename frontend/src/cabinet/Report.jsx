import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Spinner, Notice, Btn } from './ui';
import ReportCharts from './ReportCharts';
import ReportExpenses from './ReportExpenses';
import { trp, monthTitle, isLockedError, reportErr, money, pct } from './reportText';

/* Год и месяц "сегодня" в часовом поясе бизнеса; today приходит из Cabinet строкой YYYY-MM-DD */
function currentYm(today) {
  const m = /^(\d{4})-(\d{2})/.exec(String(today || ''));
  if (m) return { y: Number(m[1]), m: Number(m[2]) };
  const d = new Date();
  return { y: d.getFullYear(), m: d.getMonth() + 1 };
}

/* Дата по умолчанию для нового расхода: сегодня (этот месяц) или первое число прошлого */
function defaultDate(today, ym, offset) {
  if (offset === 0 && /^\d{4}-\d{2}-\d{2}$/.test(String(today || ''))) return today;
  return ym.y + '-' + (ym.m < 10 ? '0' + ym.m : ym.m) + '-01';
}

function shiftBack(ym) {
  return ym.m === 1 ? { y: ym.y - 1, m: 12 } : { y: ym.y, m: ym.m - 1 };
}

function Card({ label, value, sub, wide }) {
  return (
    <div className={'rounded-xl bg-slate-50 p-3 ' + (wide ? 'col-span-2' : '')}>
      <div className="text-xs text-slate-500">{label}</div>
      <div className="mt-0.5 break-words text-lg font-semibold text-slate-900">{value}</div>
      {sub ? <div className="mt-0.5 text-xs text-slate-500">{sub}</div> : null}
    </div>
  );
}

function Stars({ n }) {
  const k = Math.max(0, Math.min(5, Number(n) || 0));
  return <span className="text-amber-500">{'★'.repeat(k) + '☆'.repeat(5 - k)}</span>;
}

function fmtDay(iso) {
  try {
    return new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  } catch (e) {
    return '';
  }
}

export default function Report({ ctx, today }) {
  const [offset, setOffset] = useState(0);
  const [st, setSt] = useState({ loading: true, error: null, locked: false, data: null });
  const seq = useRef(0);

  const now = currentYm(today);
  const ym = offset === 0 ? now : shiftBack(now);

  const load = useCallback(async () => {
    const my = ++seq.current;
    setSt((s) => ({ ...s, loading: true, error: null, locked: false }));
    try {
      const d = await ctx.call('report_month', { year: ym.y, month: ym.m });
      if (my !== seq.current) return;
      setSt({ loading: false, error: null, locked: false, data: d });
    } catch (e) {
      if (my !== seq.current) return;
      if (isLockedError(e)) setSt({ loading: false, error: null, locked: true, data: null });
      else setSt((s) => ({ ...s, loading: false, error: reportErr(e), locked: false }));
    }
  }, [ctx, ym.y, ym.m]);

  useEffect(() => {
    load();
  }, [load]);

  const d = st.data;
  const cur = d && d.currency;
  const bk = (d && d.bookings) || {};

  return (
    <div className="slotly-owner-screen space-y-3">
      <h1 className="text-lg font-semibold">{trp('head')}</h1>
      <div className="flex gap-2">
        <Btn variant={offset === 0 ? 'primary' : 'secondary'} className="flex-1" onClick={() => setOffset(0)}>
          {trp('thisMonth')}
        </Btn>
        <Btn variant={offset === 1 ? 'primary' : 'secondary'} className="flex-1" onClick={() => setOffset(1)}>
          {trp('prevMonth')}
        </Btn>
      </div>
      <div className="text-sm font-medium text-slate-700">{monthTitle(ym.y, ym.m)}</div>

      {st.locked ? (
        <div className="space-y-1 rounded-xl bg-slate-50 p-4">
          <div className="text-sm font-medium text-slate-900">{trp('locked')}</div>
          <div className="text-xs text-slate-500">{trp('lockedHint')}</div>
        </div>
      ) : null}

      {st.error ? (
        <div className="space-y-2">
          <Notice kind="error">{st.error}</Notice>
          <Btn variant="secondary" className="w-full" onClick={load}>
            {trp('retry')}
          </Btn>
        </div>
      ) : null}

      {st.loading && !d ? <Spinner /> : null}

      {d && !st.locked ? (
        <div className={st.loading ? 'space-y-3 opacity-60' : 'space-y-3'}>
          <div className="grid grid-cols-2 gap-2">
            <Card label={trp('m.visits')} value={d.visits} />
            <Card label={trp('m.bookings')} value={bk.total || 0} />
            <Card label={trp('m.attendance')} value={d.attendance_pct == null ? '—' : pct(d.attendance_pct)} />
            <Card label={trp('m.avg')} value={d.avg_check == null ? '—' : money(d.avg_check, cur)} />
            <Card label={trp('m.turnover')} value={money(d.turnover, cur)} />
            <Card label={trp('m.expenses')} value={money(d.expenses_total, cur)} />
            <Card label={trp('m.profit')} value={money(d.profit, cur)} wide />
          </div>

          <div className="grid grid-cols-2 gap-x-3 gap-y-1 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
            <div>
              {trp('b.completed')}: <b>{bk.completed || 0}</b>
            </div>
            <div>
              {trp('b.no_show')}: <b>{bk.no_show || 0}</b>
            </div>
            <div>
              {trp('b.cancelled')}: <b>{bk.cancelled || 0}</b>
            </div>
            <div>
              {trp('b.open')}: <b>{bk.open || 0}</b>
            </div>
          </div>

          <ReportCharts data={d} />

          <ReportExpenses ctx={ctx} year={ym.y} month={ym.m} currency={cur} defaultDate={defaultDate(today, ym, offset)} onChange={load} />

          <div className="space-y-2">
            <h2 className="text-sm font-semibold text-slate-500">{trp('rev.head')}</h2>
            {d.reviews && d.reviews.items && d.reviews.items.length > 0 ? (
              <>
                <div className="text-xs text-slate-500">
                  {trp('rev.count')}: {d.reviews.count}
                </div>
                {d.reviews.items.map((r) => (
                  <div key={r.id} className="space-y-0.5 rounded-xl bg-slate-50 p-3">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="break-words font-medium text-slate-900">{r.author_name}</span>
                      <Stars n={r.rating} />
                    </div>
                    {r.text ? <div className="break-words text-sm text-slate-700">{r.text}</div> : null}
                    <div className="text-xs text-slate-500">{fmtDay(r.created_at)}</div>
                  </div>
                ))}
              </>
            ) : (
              <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">{trp('rev.empty')}</div>
            )}
          </div>

          <div className="space-y-1 text-xs text-slate-500">
            <p>{trp('noteAttendance')}</p>
            <p>{trp('noteTurnover')}</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
// конец файла Report.jsx
