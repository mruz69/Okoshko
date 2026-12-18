import React from 'react';
import { t } from './lib';

export function Spinner() {
  return (
    <div className="flex justify-center p-8">
      <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-slate-200 border-t-slate-700" />
    </div>
  );
}

export function Notice({ kind = 'info', children }) {
  const styles = {
    info: 'border-slate-200 bg-slate-50 text-slate-700',
    error: 'border-red-200 bg-red-50 text-red-800',
    ok: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    warn: 'border-amber-200 bg-amber-50 text-amber-900',
  };
  return <div role={kind === 'error' ? 'alert' : 'status'} className={`rounded-2xl border px-4 py-3 text-sm leading-5 ${styles[kind] || styles.info}`}>{children}</div>;
}

export function Btn({ variant = 'primary', className = '', busy, disabled, children, ...rest }) {
  const styles = {
    primary: 'bg-slate-900 text-white shadow-sm hover:bg-slate-800 active:bg-black',
    secondary: 'border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 active:bg-slate-100',
    danger: 'border border-red-100 bg-red-50 text-red-700 hover:bg-red-100 active:bg-red-200',
    ghost: 'text-slate-700 hover:bg-slate-100 active:bg-slate-200',
  };
  return (
    <button
      type="button"
      disabled={disabled || busy}
      className={`inline-flex min-h-11 items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-45 ${styles[variant] || styles.primary} ${className}`}
      {...rest}
    >
      {busy ? '…' : children}
    </button>
  );
}

export function Field({ label, hint, children }) {
  return (
    <label className="block space-y-1.5">
      {label && <span className="block text-[13px] font-semibold tracking-[0.01em] text-slate-700">{label}</span>}
      {children}
      {hint && <span className="block text-xs leading-5 text-slate-500">{hint}</span>}
    </label>
  );
}

const inputCls = 'min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-base text-slate-900 shadow-sm shadow-slate-950/[0.02] outline-none transition-[border-color,box-shadow] placeholder:text-slate-400 hover:border-slate-300 focus:border-slate-500 focus:ring-2 focus:ring-slate-900/10 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500';
export function Input(props) {
  return <input {...props} className={`${inputCls} ${props.className || ''}`} />;
}
export function TextArea(props) {
  return <textarea rows={3} {...props} className={`${inputCls} min-h-24 resize-y ${props.className || ''}`} />;
}
export function Select({ children, ...props }) {
  return (
    <select {...props} className={`${inputCls} ${props.className || ''}`}>
      {children}
    </select>
  );
}

export function Badge({ tone = 'slate', children }) {
  const tones = {
    slate: 'border-slate-200 bg-slate-100 text-slate-700',
    green: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    amber: 'border-amber-200 bg-amber-50 text-amber-800',
    red: 'border-red-200 bg-red-50 text-red-700',
    blue: 'border-blue-200 bg-blue-50 text-blue-800',
  };
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold leading-none ${tones[tone] || tones.slate}`}>{children}</span>;
}

export function Toggle({ checked, onChange, label }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-slate-800">
      <input type="checkbox" className="h-5 w-5 shrink-0 rounded accent-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

/* Нижняя шторка поверх экрана */
export function Sheet({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end bg-slate-950/45 backdrop-blur-[2px]" onClick={onClose}>
      <div
        className="max-h-[92dvh] w-full space-y-4 overflow-y-auto rounded-t-[1.5rem] border border-slate-200/80 bg-white p-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-1 h-1 w-9 rounded-full bg-slate-200" />
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold tracking-tight text-slate-950">{title}</h2>
          <button type="button" onClick={onClose} className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-xl leading-none text-slate-500 transition-colors hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500" aria-label={t('common.close')}>
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ConfirmDialog({ text, yes, onYes, onNo, busy }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-5 backdrop-blur-[2px]">
      <div className="w-full max-w-sm space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl">
        <p className="text-[15px] leading-6 text-slate-800">{text}</p>
        <div className="flex gap-2">
          <Btn variant="secondary" className="flex-1" onClick={onNo}>
            {t('common.no')}
          </Btn>
          <Btn variant="danger" className="flex-1" busy={busy} onClick={onYes}>
            {yes || t('common.yes')}
          </Btn>
        </div>
      </div>
    </div>
  );
}

/* ---------- недельный шаблон графика (используется в онбординге и в расписании) ---------- */
const DAYS = [1, 2, 3, 4, 5, 6, 7];

export function defaultWeek() {
  const w = {};
  DAYS.forEach((d) => {
    w[d] = { on: d <= 5, start: '10:00', end: '19:00', br: true, bs: '13:00', be: '14:00' };
  });
  return w;
}

export function weekFromTemplate(tpl) {
  if (!tpl || typeof tpl !== 'object') return defaultWeek();
  const w = {};
  DAYS.forEach((d) => {
    const x = tpl[String(d)];
    if (x && typeof x === 'object') {
      const b = Array.isArray(x.breaks) && x.breaks[0] ? x.breaks[0] : null;
      w[d] = { on: true, start: x.start || '10:00', end: x.end || '19:00', br: !!b, bs: b ? b.start : '13:00', be: b ? b.end : '14:00' };
    } else {
      w[d] = { on: false, start: '10:00', end: '19:00', br: false, bs: '13:00', be: '14:00' };
    }
  });
  return w;
}

export function weekToApi(w) {
  const out = {};
  DAYS.forEach((d) => {
    const x = w[d];
    out[String(d)] = x.on ? { start: x.start, end: x.end, breaks: x.br ? [{ start: x.bs, end: x.be }] : [] } : null;
  });
  return out;
}

export function WeekEditor({ value, onChange }) {
  const set = (d, patch) => onChange({ ...value, [d]: { ...value[d], ...patch } });
  return (
    <div className="space-y-2.5">
      {DAYS.map((d) => {
        const x = value[d];
        return (
          <div key={d} className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm shadow-slate-950/[0.02]">
            <Toggle checked={x.on} onChange={(v) => set(d, { on: v })} label={t('dow.' + d)} />
            {x.on && (
              <div className="mt-3 space-y-3 border-t border-slate-100 pt-3">
                <div className="flex items-center gap-2">
                  <Input type="time" step="900" value={x.start} onChange={(e) => set(d, { start: e.target.value })} />
                  <span className="text-slate-400">–</span>
                  <Input type="time" step="900" value={x.end} onChange={(e) => set(d, { end: e.target.value })} />
                </div>
                <Toggle checked={x.br} onChange={(v) => set(d, { br: v })} label={t('week.break')} />
                {x.br && (
                  <div className="flex items-center gap-2">
                    <Input type="time" step="900" value={x.bs} onChange={(e) => set(d, { bs: e.target.value })} />
                    <span className="text-slate-400">–</span>
                    <Input type="time" step="900" value={x.be} onChange={(e) => set(d, { be: e.target.value })} />
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
// конец файла ui.jsx
