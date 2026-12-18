import React, { useEffect, useMemo, useState } from 'react';
import { isHex, readableAccent } from '../lib/accent.js';

const PRESETS = [
  '#38536b', '#3f6474', '#526b61', '#6b5b73',
  '#78595a', '#6c6255', '#465569', '#5c6672',
];
const TEXT_PRESETS = ['#111827', '#334155', '#64748b', '#94a3b8', '#cbd5e1', '#f8fafc'];

const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

function hexToHsl(hex) {
  const values = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = values;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const delta = max - min;
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (delta) {
    s = delta / (1 - Math.abs(2 * l - 1));
    if (max === r) h = 60 * (((g - b) / delta) % 6);
    else if (max === g) h = 60 * ((b - r) / delta + 2);
    else h = 60 * ((r - g) / delta + 4);
  }
  return [((h + 360) % 360), s * 100, l * 100];
}

function hslToHex(h, s, l) {
  s /= 100; l /= 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const rgb = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] :
    h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return '#' + rgb.map((v) => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('');
}

export default function ColorPicker({ value, onChange, label = 'Цвет акцента', disabled = false, kind = 'accent' }) {
  const [open, setOpen] = useState(false);
  const [hex, setHex] = useState(isHex(value) ? value.toLowerCase() : PRESETS[0]);
  const isText = kind === 'text';
  const palette = isText ? [...TEXT_PRESETS, ...PRESETS] : PRESETS;
  const minBrightness = isText ? 8 : 24;
  const maxBrightness = isText ? 92 : 48;
  const [hue, setHue] = useState(210);
  const [brightness, setBrightness] = useState(34);

  useEffect(() => {
    if (isHex(value)) {
      const next = value.toLowerCase();
      setHex(next);
      const [h, , l] = hexToHsl(next);
      setHue(Math.round(h));
      setBrightness(clamp(Math.round(l), minBrightness, maxBrightness));
    }
  }, [value]);

  const selected = isHex(hex) ? (isText ? hex : readableAccent(hex)) : PRESETS[0];
  const preview = useMemo(() => hslToHex(hue, isText ? 32 : 42, brightness), [hue, brightness, isText]);

  const choose = (next) => {
    if (!isHex(next)) return;
    const safe = isText ? next.toLowerCase() : readableAccent(next.toLowerCase());
    setHex(safe);
    const [h, , l] = hexToHsl(safe);
    setHue(Math.round(h));
    setBrightness(clamp(Math.round(l), minBrightness, maxBrightness));
    onChange(safe);
  };

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(true)}
        className="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 text-left disabled:opacity-50"
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <span className="h-9 w-9 shrink-0 rounded-full border border-black/10" style={{ backgroundColor: selected }} />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium text-slate-800">{label}</span>
          <span className="block text-xs uppercase text-slate-500">{selected}</span>
        </span>
        <span className="text-sm font-medium text-slate-500">Изменить</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-[60] flex items-end bg-slate-950/45" onClick={() => setOpen(false)}>
          <section
            role="dialog"
            aria-modal="true"
            aria-label={label}
            className="max-h-[88vh] w-full overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-slate-200" />
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-slate-900">{label}</h2>
              <button type="button" onClick={() => setOpen(false)} className="rounded-full px-3 py-2 text-sm font-medium text-slate-600">Закрыть</button>
            </div>

            <div className="grid grid-cols-4 gap-3">
              {palette.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => choose(preset)}
                  aria-label={preset}
                  aria-pressed={selected === (isText ? preset : readableAccent(preset))}
                  className={`h-12 rounded-xl border-2 ${selected === (isText ? preset : readableAccent(preset)) ? 'border-blue-600 ring-2 ring-blue-100' : 'border-slate-200'}`}
                  style={{ backgroundColor: preset }}
                />
              ))}
            </div>

            <div className="mt-5 space-y-4">
              <div className="flex items-center justify-between">
                <label htmlFor="slotly-color-hue" className="text-sm font-medium text-slate-700">Оттенок</label>
                <span className="text-xs tabular-nums text-slate-500">{hue}°</span>
              </div>
              <input id="slotly-color-hue" type="range" min="0" max="359" value={hue} onChange={(e) => {
                const nextHue = Number(e.target.value);
                setHue(nextHue);
                choose(hslToHex(nextHue, isText ? 32 : 42, brightness));
              }} className="w-full accent-slate-600" />
              <div className="flex items-center justify-between">
                <label htmlFor="slotly-color-brightness" className="text-sm font-medium text-slate-700">Яркость</label>
                <span className="text-xs tabular-nums text-slate-500">{brightness}%</span>
              </div>
              <input id="slotly-color-brightness" type="range" min={minBrightness} max={maxBrightness} value={brightness} onChange={(e) => {
                const nextBrightness = Number(e.target.value);
                setBrightness(nextBrightness);
                choose(hslToHex(hue, isText ? 32 : 42, nextBrightness));
              }} className="w-full accent-slate-600" />
              <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-3">
                <span className="h-10 w-10 rounded-full" style={{ backgroundColor: isText ? preview : readableAccent(preview) }} />
                <div className="min-w-0 flex-1">
                  <label htmlFor="slotly-color-hex" className="block text-xs text-slate-500">HEX</label>
                  <input id="slotly-color-hex" value={hex} maxLength={7} onChange={(e) => {
                    const next = e.target.value.trim();
                    setHex(next);
                    if (isHex(next)) choose(next);
                  }} className="w-full bg-transparent text-sm font-medium uppercase text-slate-900 outline-none" />
                </div>
              </div>
            </div>
            <button type="button" onClick={() => setOpen(false)} className="mt-5 w-full rounded-xl bg-slate-800 px-4 py-3 text-sm font-semibold text-white">Готово</button>
          </section>
        </div>
      )}
    </>
  );
}
