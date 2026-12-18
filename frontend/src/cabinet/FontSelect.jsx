import React, { useEffect, useState } from 'react';
import { FONTS, GOOGLE_FONTS, loadFont } from '../lib/brand.js';
import { tm } from './moreText';

const NAMES = {
  system: 'Системный', serif: 'С засечками', rounded: 'Округлый',
  inter: 'Inter', roboto: 'Roboto', montserrat: 'Montserrat',
  nunito: 'Nunito', manrope: 'Manrope', playfair: 'Playfair Display',
  lora: 'Lora', comfortaa: 'Comfortaa',
};

export default function FontSelect({ value, onChange, disabled = false }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (GOOGLE_FONTS[value]) loadFont(value);
  }, [value]);
  const currentName = NAMES[value] || tm('brand.font.' + value);

  const choose = (key) => {
    if (!FONTS[key]) return;
    if (GOOGLE_FONTS[key]) loadFont(key);
    onChange(key);
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 text-left disabled:opacity-50"
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <span className="min-w-0">
          <span className="block text-sm font-medium text-slate-800">Шрифт</span>
          <span className="block text-sm text-slate-500" style={{ fontFamily: FONTS[value] }}>{currentName}</span>
        </span>
        <span className="text-sm font-medium text-slate-500">Выбрать</span>
      </button>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-end bg-slate-950/45" onClick={() => setOpen(false)}>
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Выбор шрифта"
            className="max-h-[88vh] w-full overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-slate-200" />
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Выбор шрифта</h2>
              <button type="button" onClick={() => setOpen(false)} className="rounded-full px-3 py-2 text-sm font-medium text-slate-600">Закрыть</button>
            </div>
            <div className="space-y-2">
              {Object.keys(FONTS).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => choose(key)}
                  aria-pressed={value === key}
                  className={`flex w-full items-center justify-between rounded-xl border-2 p-3 text-left ${value === key ? 'border-blue-600 bg-blue-50' : 'border-slate-200 bg-white'}`}
                >
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-slate-900" style={{ fontFamily: FONTS[key] }}>{NAMES[key] || key}</span>
                    <span className="block text-xs text-slate-500" style={{ fontFamily: FONTS[key] }}>Пример текста Slotly</span>
                  </span>
                  {value === key ? <span className="text-sm font-semibold text-blue-600">Выбран</span> : null}
                </button>
              ))}
            </div>
          </section>
        </div>
      )}
    </>
  );
}
