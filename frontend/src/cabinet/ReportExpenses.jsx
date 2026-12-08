import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Spinner, Notice, Btn } from './ui';
import { trp, money, expenseErr } from './reportText';

const INPUT = 'w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900';
const AMOUNT_RE = /^\d{1,9}([.,]\d{1,2})?$/;

function pad(n) {
  return n < 10 ? '0' + n : String(n);
}

function shortDate(iso) {
  const m = /^\d{4}-(\d{2})-(\d{2})/.exec(String(iso || ''));
  return m ? m[2] + '.' + m[1] : '';
}

function FieldBox({ label, hint, children }) {
  return (
    <label className="block space-y-1">
      <span className="block text-sm font-medium text-slate-700">{label}</span>
      {children}
      {hint ? <span className="block text-xs text-slate-500">{hint}</span> : null}
    </label>
  );
}

export default function ReportExpenses({ ctx, year, month, currency, defaultDate, onChange }) {
  const [list, setList] = useState({ loading: true, error: null, items: [], total: 0 });
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const [askId, setAskId] = useState(null);
  const seq = useRef(0);

  const first = year + '-' + pad(month) + '-01';
  const last = year + '-' + pad(month) + '-' + pad(new Date(year, month, 0).getDate());

  const load = useCallback(async () => {
    const my = ++seq.current;
    setList((s) => ({ ...s, loading: true, error: null }));
    try {
      const d = await ctx.call('expenses_list', { year, month });
      if (my !== seq.current) return;
      setList({ loading: false, error: null, items: (d && d.items) || [], total: Number((d && d.total) || 0) });
    } catch (e) {
      if (my !== seq.current) return;
      setList((s) => ({ ...s, loading: false, error: expenseErr(e) }));
    }
  }, [ctx, year, month]);

  useEffect(() => {
    setForm(null);
    setAskId(null);
    setErr(null);
    load();
  }, [load]);

  function openForm() {
    setErr(null);
    setForm({ amount: '', spent_on: defaultDate || first, category: '', note: '' });
  }

  function set(k, v) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function save() {
    if (busy || !form) return;
    const amount = form.amount.trim();
    if (!AMOUNT_RE.test(amount) || Number(amount.replace(',', '.')) <= 0) return setErr(trp('err.amount'));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.spent_on)) return setErr(trp('err.date'));
    setBusy(true);
    setErr(null);
    try {
      await ctx.call('expense_add', {
        amount: amount.replace(',', '.'),
        spent_on: form.spent_on,
        category: form.category.trim(),
        note: form.note.trim(),
      });
      setForm(null);
      await load();
      if (onChange) onChange();
    } catch (e) {
      setErr(expenseErr(e));
    }
    setBusy(false);
  }

  async function remove(id) {
    if (busy) return;
    setBusy(true);
    setErr(null);
    try {
      await ctx.call('expense_delete', { id });
      setAskId(null);
      await load();
      if (onChange) onChange();
    } catch (e) {
      setErr(expenseErr(e));
    }
    setBusy(false);
  }

  return (
    <div className="space-y-2">
      <h2 className="text-sm font-semibold text-slate-500">{trp('ex.head')}</h2>
      {err ? <Notice kind="error">{err}</Notice> : null}
      {list.error ? <Notice kind="error">{list.error}</Notice> : null}

      {form ? (
        <div className="space-y-3 rounded-xl bg-slate-50 p-3">
          <FieldBox label={trp('ex.amount') + (currency ? ', ' + currency : '')}>
            <input className={INPUT} inputMode="decimal" value={form.amount} onChange={(e) => set('amount', e.target.value)} />
          </FieldBox>
          <FieldBox label={trp('ex.date')} hint={trp('ex.dateHint')}>
            <input className={INPUT} type="date" min={first} max={last} value={form.spent_on} onChange={(e) => set('spent_on', e.target.value)} />
          </FieldBox>
          <FieldBox label={trp('ex.category')} hint={trp('ex.categoryHint')}>
            <input className={INPUT} maxLength={40} value={form.category} onChange={(e) => set('category', e.target.value)} />
          </FieldBox>
          <FieldBox label={trp('ex.note')}>
            <input className={INPUT} maxLength={300} value={form.note} onChange={(e) => set('note', e.target.value)} />
          </FieldBox>
          <Btn className="w-full" onClick={save}>
            {busy ? trp('ex.saving') : trp('ex.save')}
          </Btn>
          <Btn variant="secondary" className="w-full" onClick={() => setForm(null)}>
            {trp('ex.cancel')}
          </Btn>
        </div>
      ) : (
        <Btn variant="secondary" className="w-full" onClick={openForm}>
          {trp('ex.add')}
        </Btn>
      )}

      {list.loading && list.items.length === 0 ? <Spinner /> : null}
      {!list.loading && !list.error && list.items.length === 0 ? (
        <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">{trp('ex.empty')}</div>
      ) : null}

      {list.items.map((x) => (
        <div key={x.id} className="space-y-1 rounded-xl bg-slate-50 p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 text-sm">
              <span className="font-semibold text-slate-900">{money(x.amount, currency)}</span>
              <span className="ml-2 text-xs text-slate-500">{shortDate(x.spent_on)}</span>
              {x.category ? <span className="ml-2 break-words text-xs text-slate-600">{x.category}</span> : null}
            </div>
            {askId === x.id ? null : (
              <button type="button" className="shrink-0 text-xs text-slate-500 underline" onClick={() => setAskId(x.id)}>
                {trp('ex.delete')}
              </button>
            )}
          </div>
          {x.note ? <div className="break-words text-xs text-slate-600">{x.note}</div> : null}
          {askId === x.id ? (
            <div className="space-y-2 pt-1">
              <div className="text-sm text-slate-900">{trp('ex.deleteAsk')}</div>
              <div className="flex gap-2">
                <Btn className="flex-1" onClick={() => remove(x.id)}>
                  {trp('ex.deleteYes')}
                </Btn>
                <Btn variant="secondary" className="flex-1" onClick={() => setAskId(null)}>
                  {trp('ex.deleteNo')}
                </Btn>
              </div>
            </div>
          ) : null}
        </div>
      ))}

      {list.items.length > 0 ? (
        <div className="text-right text-sm text-slate-700">
          {trp('ex.total')}: <b>{money(list.total, currency)}</b>
        </div>
      ) : null}
    </div>
  );
}
// конец файла ReportExpenses.jsx
