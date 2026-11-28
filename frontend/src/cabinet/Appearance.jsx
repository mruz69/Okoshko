import React, { useState } from 'react';
import { Notice, Btn, Badge } from './ui';
import { tm, errMsg } from './moreText';
import { getThemeMode } from '../lib/theme.js';
import { SCHEMES } from '../lib/accent.js';
import { applyCabinetTheme, getCabinetScheme } from './themeSync';

const MODES = ['auto', 'light', 'dark'];

export default function Appearance({ ctx }) {
  const [mode, setMode] = useState(getThemeMode());
  const [scheme, setScheme] = useState(getCabinetScheme());
  const [msg, setMsg] = useState(null);

  /* Цвета меняются сразу, на сервер сохраняем следом */
  const choose = async (patch) => {
    const next = { mode, scheme, ...patch };
    setMode(next.mode);
    setScheme(next.scheme);
    applyCabinetTheme(next);
    setMsg(null);
    try {
      await ctx.call('theme_save', next);
      setMsg({ kind: 'ok', text: tm('app.saved') });
    } catch (e) {
      setMsg({ kind: 'error', text: tm('app.notSaved') + ' ' + errMsg(e) });
    }
  };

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
              onClick={() => choose({ scheme: s.id })}
              className={`flex flex-col items-center gap-1.5 rounded-xl border-2 p-3 text-xs ${scheme === s.id ? 'border-blue-600' : 'border-slate-200'}`}
            >
              <span className="h-8 w-8 rounded-full" style={{ backgroundColor: s.hex }} />
              <span className="text-slate-800">{tm('app.scheme.' + s.id)}</span>
            </button>
          ))}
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
