import React, { useEffect, useState } from 'react';
import { Notice, Btn, Badge, Field, Input, Toggle } from './ui';
import { tm, errMsg } from './moreText';
import { getThemeMode } from '../lib/theme.js';
import { SCHEMES, isHex, readableAccent } from '../lib/accent.js';
import { normalizeBrand } from '../lib/brand.js';
import { applyCabinetTheme, getCabinetTheme } from './themeSync';

const MODES = ['auto', 'light', 'dark'];

export default function Appearance({ ctx }) {
  const [mode, setMode] = useState(getThemeMode());
  const [theme, setTheme] = useState(getCabinetTheme());
  const [allowed, setAllowed] = useState(false);
  const [hexText, setHexText] = useState(getCabinetTheme().accent || '');
  const [msg, setMsg] = useState(null);

  /* Узнаём, доступны ли свой цвет и оттенок фона на тарифе */
  useEffect(() => {
    ctx
      .call('theme_get')
      .then((d) => setAllowed(!!d.allowed))
      .catch(() => setAllowed(false));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const show = (next) => {
    setMode(next.mode);
    setTheme({ scheme: next.scheme, accent: next.accent || null, tint: !!next.tint });
    setHexText(next.accent || '');
  };

  /* Цвета меняются сразу, на сервер сохраняем следом. При ошибке возвращаем то, что на сервере. */
  const choose = async (patch) => {
    const next = { mode, ...theme, ...patch };
    show(next);
    applyCabinetTheme(next);
    setMsg(null);
    try {
      await ctx.call('theme_save', next);
      setMsg({ kind: 'ok', text: tm('app.saved') });
    } catch (e) {
      setMsg({ kind: 'error', text: tm('app.notSaved') + ' ' + errMsg(e) });
      try {
        const d = await ctx.call('theme_get');
        show(d);
        applyCabinetTheme(d);
        setAllowed(!!d.allowed);
      } catch (e2) {
        /* останется то, что выбрано на этом устройстве */
      }
    }
  };

  const pickCustom = (value) => {
    setHexText(value);
    if (isHex(value)) choose({ scheme: 'custom', accent: value.toLowerCase() });
  };

  const takeBrand = async () => {
    setMsg(null);
    try {
      const d = await ctx.call('brand_get');
      const b = normalizeBrand(d.theme);
      if (b.scheme === 'custom') await choose({ scheme: 'custom', accent: b.accent });
      else await choose({ scheme: b.scheme, accent: null });
    } catch (e) {
      setMsg({ kind: 'error', text: errMsg(e) });
    }
  };

  const custom = theme.scheme === 'custom';
  const darkened = custom && isHex(theme.accent) && readableAccent(theme.accent) !== theme.accent;

  return (
    <div className="space-y-5">
      <h1 className="text-lg font-semibold">{tm('app.title')}</h1>

      <div className="space-y-2">
        <h2 className="text-sm font-semibold text-slate-500">{tm('app.mode')}</h2>
        <div className="flex rounded-xl bg-slate-100 p-1 text-sm">
          {MODES.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => choose({ mode: m })}
              className={`flex-1 rounded-lg py-1.5 ${mode === m ? 'bg-white font-medium shadow-sm' : 'text-slate-600'}`}
            >
              {tm('app.mode.' + m)}
            </button>
          ))}
        </div>
        <p className="text-xs text-slate-500">{tm('app.modeHint')}</p>
      </div>

      <div className="space-y-2">
        <h2 className="text-sm font-semibold text-slate-500">{tm('app.scheme')}</h2>
        <div className="grid grid-cols-3 gap-2">
          {SCHEMES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => choose({ scheme: s.id, accent: null })}
              className={`flex flex-col items-center gap-1.5 rounded-xl border-2 p-3 text-xs ${theme.scheme === s.id ? 'border-blue-600' : 'border-slate-200'}`}
            >
              <span className="h-8 w-8 rounded-full" style={{ backgroundColor: s.hex }} />
              <span className="text-slate-800">{tm('app.scheme.' + s.id)}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-slate-500">{tm('app.own')}</h2>
          {!allowed && <Badge tone="blue">Pro</Badge>}
        </div>
        {!allowed && <Notice>{tm('app.proLocked')}</Notice>}
        <div className={allowed ? 'space-y-3' : 'pointer-events-none space-y-3 opacity-50'}>
          <div className={`flex items-center gap-3 rounded-xl border-2 p-3 ${custom ? 'border-blue-600' : 'border-slate-200'}`}>
            <input
              type="color"
              aria-label={tm('app.custom')}
              value={isHex(theme.accent) ? theme.accent : '#2563eb'}
              onChange={(e) => pickCustom(e.target.value)}
              className="h-10 w-14 rounded-lg border border-slate-300 bg-white p-0"
            />
            <div className="flex-1">
              <Field label={tm('app.custom')}>
                <Input value={hexText} placeholder="#2563eb" maxLength={7} onChange={(e) => pickCustom(e.target.value.trim())} />
              </Field>
            </div>
          </div>
          {darkened && <p className="text-xs text-slate-500">{tm('app.darkened')}</p>}
          <div className="space-y-1">
            <Toggle checked={theme.tint} onChange={(v) => choose({ tint: v })} label={tm('app.tint')} />
            <p className="text-xs text-slate-500">{tm('app.tintHint')}</p>
          </div>
          <Btn variant="secondary" className="w-full" onClick={takeBrand}>
            {tm('app.takeBrand')}
          </Btn>
        </div>
      </div>

      <div className="space-y-2">
        <h2 className="text-sm font-semibold text-slate-500">{tm('app.preview')}</h2>
        <div className="space-y-3 rounded-xl border border-slate-200 p-3">
          <div className="flex gap-2">
            <Btn className="flex-1">{tm('app.pvPrimary')}</Btn>
            <Btn variant="secondary" className="flex-1">
              {tm('app.pvSecondary')}
            </Btn>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone="blue">Pro</Badge>
            <span className="text-sm text-blue-600">{tm('app.pvLink')}</span>
          </div>
          <Notice>{tm('app.pvNotice')}</Notice>
        </div>
      </div>

      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      <p className="text-xs text-slate-500">{tm('app.syncHint')}</p>
    </div>
  );
}
// конец файла Appearance.jsx
