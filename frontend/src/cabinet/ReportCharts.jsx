import React from 'react';
import { trp } from './reportText';

const W = 320;
const H = 130;
const PAD_L = 22;
const PAD_B = 16;
const PAD_T = 12;

function DayBars({ days }) {
  const n = days.length || 1;
  const max = Math.max(1, ...days.map((x) => x.n));
  const total = days.reduce((a, x) => a + x.n, 0);
  const plotW = W - PAD_L - 4;
  const plotH = H - PAD_B - PAD_T;
  const step = plotW / n;
  const bw = Math.max(2, step - 2);

  if (total === 0) {
    return <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">{trp('ch.empty')}</div>;
  }

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={trp('ch.days')}>
      <line x1={PAD_L} y1={H - PAD_B} x2={W - 4} y2={H - PAD_B} className="stroke-slate-300" strokeWidth="1" />
      <text x={PAD_L - 4} y={PAD_T + 3} textAnchor="end" fontSize="9" className="fill-slate-500" style={{ fill: "var(--owner-chart-completed)" }}>
        {max}
      </text>
      <text x={PAD_L - 4} y={H - PAD_B} textAnchor="end" fontSize="9" className="fill-slate-500">
        0
      </text>
      {days.map((x, i) => {
        const h = (x.n / max) * plotH;
        const bx = PAD_L + i * step + (step - bw) / 2;
        return (
          <g key={x.day}>
            {x.n > 0 ? (
              <rect x={bx} y={H - PAD_B - h} width={bw} height={h} rx="1.5" style={{ fill: "var(--owner-chart-completed)" }}>
                <title>{x.day + ': ' + x.n}</title>
              </rect>
            ) : null}
            {x.day === 1 || x.day % 5 === 0 ? (
              <text x={bx + bw / 2} y={H - 3} textAnchor="middle" fontSize="9" className="fill-slate-500">
                {x.day}
              </text>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}

const SEG = [
  { key: 'completed', label: 'b.completed', cls: 'stroke-slate-600', dot: 'bg-slate-600' },
  { key: 'no_show', label: 'b.no_show', cls: 'stroke-slate-400', dot: 'bg-slate-400' },
  { key: 'cancelled', label: 'b.cancelled', cls: 'stroke-slate-300', dot: 'bg-slate-300' },
];

function Donut({ bk }) {
  const vals = SEG.map((s) => Number(bk[s.key]) || 0);
  const sum = vals.reduce((a, v) => a + v, 0);
  if (sum === 0) {
    return <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">{trp('ch.empty')}</div>;
  }
  const R = 38;
  const C = 2 * Math.PI * R;
  let acc = 0;

  return (
    <div className="flex items-center gap-4 rounded-xl bg-slate-50 p-3">
      <svg viewBox="0 0 100 100" className="h-28 w-28 shrink-0" role="img" aria-label={trp('ch.status')}>
        <circle cx="50" cy="50" r={R} fill="none" className="stroke-slate-200" strokeWidth="14" />
        <g transform="rotate(-90 50 50)">
          {SEG.map((s, i) => {
            const len = (vals[i] / sum) * C;
            const off = acc;
            acc += len;
            if (vals[i] === 0) return null;
            return (
              <circle
                key={s.key}
                cx="50"
                cy="50"
                r={R}
                fill="none"
                style={{ stroke: `var(--owner-chart-${s.key})` }}
                strokeWidth="14"
                strokeDasharray={`${len} ${C - len}`}
                strokeDashoffset={-off}
              />
            );
          })}
        </g>
        <text x="50" y="55" textAnchor="middle" fontSize="18" fontWeight="600" className="fill-slate-900">
          {sum}
        </text>
      </svg>
      <div className="min-w-0 flex-1 space-y-1.5 text-sm text-slate-700">
        {SEG.map((s, i) => (
          <div key={s.key} className="flex items-center gap-2">
            <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: `var(--owner-chart-${s.key})` }} />
            <span className="flex-1">{trp(s.label)}</span>
            <b>{vals[i]}</b>
            <span className="w-10 text-right text-xs text-slate-500">{Math.round((vals[i] / sum) * 100)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ReportCharts({ data }) {
  const days = (data && data.by_day) || [];
  const bk = (data && data.bookings) || {};
  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <h2 className="text-sm font-semibold text-slate-500">
          {trp('ch.days')} <span className="font-normal">({trp('ch.daysHint')})</span>
        </h2>
        <DayBars days={days} />
      </div>
      <div className="space-y-1">
        <h2 className="text-sm font-semibold text-slate-500">{trp('ch.status')}</h2>
        <Donut bk={bk} />
      </div>
    </div>
  );
}
// конец файла ReportCharts.jsx
