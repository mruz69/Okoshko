import React, { useEffect, useState } from 'react';
import { Spinner, Notice, Btn, Badge, Field, Input } from './ui';
import { tm, errMsg } from './moreText';
import FontPicker from './FontPicker';
import BrandPreview, { PV } from './BrandPreview';
import MediaEditor from './MediaEditor';
import { SCHEMES, accentVars, isHex, readableAccent } from '../lib/accent.js';
import { DEFAULT_BRAND, RADII, FONTS, MODES, normalizeBrand, brandAccentHex } from '../lib/brand.js';

const RADIUS_KEYS = ['sharp', 'normal', 'round'];

/* Строки режима лежат здесь, чтобы не трогать moreText.js */
const MODE_TEXT = {
  title: 'Режим',
  auto: 'Авто',
  light: 'Светлая',
  dark: 'Тёмная',
  hint: 'Авто: по теме Telegram у клиента. Светлая или Тёмная: этот режим включится у всех клиентов при открытии записи. Маленький предпросмотр режим не показывает, полный экран показывает.',
};

/* Эмодзи: убираем буквы, цифры и спецзнаки, не больше 12 символов */
function cleanEmoji(v) {
  return Array.from(String(v).replace(/[\p{L}\p{N}\s<>&"{}]/gu, '')).slice(0, 12).join('');
}

function Choice({ on, onClick, children, style }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={style}
      className={`flex-1 rounded-lg py-1.5 text-sm ${on ? 'bg-white font-medium shadow-sm' : 'text-slate-600'}`}
    >
      {children}
    </button>
  );
}

export default function BrandTheme({ ctx }) {
  const [state, setState] = useState({ loading: true, error: null, allowed: false, saved: null });
  const [form, setForm] = useState(DEFAULT_BRAND);
  const [hexText, setHexText] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [full, setFull] = useState(false);
  const [media, setMedia] = useState({});
  const [, setTick] = useState(0);

  const load = () => {
    setState({ loading: true, error: null, allowed: false, saved: null });
    ctx
      .call('brand_get')
      .then((d) => {
        const th = normalizeBrand(d.theme);
        setState({ loading: false, error: null, allowed: !!d.allowed, saved: th });
        setForm(th);
        setHexText(th.accent || '');
      })
      .catch((e) => setState({ loading: false, error: errMsg(e), allowed: false, saved: null }));
  };

  useEffect(() => {
    load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (state.loading) return <Spinner />;
  if (state.error) {
    return (
      <div className="space-y-3">
        <Notice kind="error">{state.error}</Notice>
        <Btn className="w-full" onClick={load}>
          {tm('more2.retry')}
        </Btn>
      </div>
    );
  }

  const allowed = state.allowed;
  const set = (patch) => {
    setMsg(null);
    setForm({ ...form, ...patch });
  };
  const changed = JSON.stringify(form) !== JSON.stringify(state.saved);
  const rawHex = form.scheme === 'custom' ? form.accent : (SCHEMES.find((s) => s.id === form.scheme) || SCHEMES[0]).hex;
  const hex = brandAccentHex(form);
  const darkened = isHex(rawHex) && readableAccent(rawHex) !== rawHex.toLowerCase();
  const dark = document.documentElement.classList.contains('dark');
  const r = RADII[form.radius];
  const previewStyle = {
    ...accentVars(hex, dark),
    '--r-lg': r[0],
    '--r-xl': r[1],
    '--r-2xl': r[2],
    fontFamily: FONTS[form.font],
  };
  /* Полный предпросмотр показывает режим бизнеса: палитру акцента считаем под него */
  const fullDark = form.mode === 'dark' ? true : form.mode === 'light' ? false : dark;
  const fullStyle = { ...previewStyle, ...accentVars(hex, fullDark) };

  const pickCustom = (value) => {
    setHexText(value);
    if (isHex(value)) set({ scheme: 'custom', accent: value.toLowerCase() });
  };

  const save = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const d = await ctx.call('brand_save', { theme: form });
      const th = normalizeBrand(d.theme);
      setState({ loading: false, error: null, allowed: true, saved: th });
      setForm(th);
      setHexText(th.accent || '');
      setMsg({ kind: 'ok', text: tm('brand.saved') });
    } catch (e) {
      setMsg({ kind: 'error', text: errMsg(e) });
    }
    setBusy(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <h1 className="text-lg font-semibold">{tm('brand.title')}</h1>
        {!allowed && <Badge tone="blue">Pro</Badge>}
      </div>
      {!allowed ? <Notice>{tm('brand.locked')}</Notice> : <p className="text-sm text-slate-600">{tm('brand.intro')}</p>}

      <div className={allowed ? 'space-y-5' : 'pointer-events-none space-y-5 opacity-50'}>
        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-slate-500">{tm('brand.color')}</h2>
          <div className="grid grid-cols-3 gap-2">
            {SCHEMES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setHexText('');
                  set({ scheme: s.id, accent: null });
                }}
                className={`flex flex-col items-center gap-1.5 rounded-xl border-2 p-3 text-xs ${form.scheme === s.id ? 'border-blue-600' : 'border-slate-200'}`}
              >
                <span className="h-8 w-8 rounded-full" style={{ backgroundColor: s.hex }} />
                <span className="text-slate-800">{tm('app.scheme.' + s.id)}</span>
              </button>
            ))}
          </div>
          <div className={`flex items-center gap-3 rounded-xl border-2 p-3 ${form.scheme === 'custom' ? 'border-blue-600' : 'border-slate-200'}`}>
            <input
              type="color"
              aria-label={tm('brand.custom')}
              value={isHex(form.accent) ? form.accent : '#2563eb'}
              onChange={(e) => pickCustom(e.target.value)}
              className="h-10 w-14 rounded-lg border border-slate-300 bg-white p-0"
            />
            <div className="flex-1">
              <Field label={tm('brand.custom')}>
                <Input value={hexText} placeholder="#2563eb" maxLength={7} onChange={(e) => pickCustom(e.target.value.trim())} />
              </Field>
            </div>
          </div>
          {darkened && <p className="text-xs text-slate-500">{tm('brand.darkened')}</p>}
        </div>

        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-slate-500">{tm('brand.radius')}</h2>
          <div className="flex rounded-xl bg-slate-100 p-1">
            {RADIUS_KEYS.map((k) => (
              <Choice key={k} on={form.radius === k} onClick={() => set({ radius: k })}>
                {tm('brand.radius.' + k)}
              </Choice>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-slate-500">{tm('brand.font')}</h2>
          <FontPicker value={form.font} onChange={(k) => set({ font: k })} />
        </div>

        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-slate-500">{MODE_TEXT.title}</h2>
          <div className="flex rounded-xl bg-slate-100 p-1">
            {MODES.map((k) => (
              <Choice key={k} on={form.mode === k} onClick={() => set({ mode: k })}>
                {MODE_TEXT[k]}
              </Choice>
            ))}
          </div>
          <p className="text-xs text-slate-500">{MODE_TEXT.hint}</p>
        </div>

        <Field label={tm('brand.emoji')} hint={tm('brand.emojiHint')}>
          <Input value={form.emoji} placeholder="💈" onChange={(e) => set({ emoji: cleanEmoji(e.target.value) })} />
        </Field>

        <MediaEditor ctx={ctx} onProfile={setMedia} />
      </div>

      <div className="space-y-2">
        <h2 className="text-sm font-semibold text-slate-500">{tm('brand.preview')}</h2>
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4" style={previewStyle}>
          <div className="text-lg font-bold text-slate-900">
            {form.emoji ? form.emoji + ' ' : ''}
            {ctx.business.name}
          </div>
          <div className="rounded-xl border border-blue-600 bg-blue-50 p-3">
            <div className="flex justify-between gap-3">
              <span className="font-medium text-slate-900">{tm('brand.pvService1')}</span>
              <span className="font-medium text-slate-900">25 €</span>
            </div>
            <p className="mt-1 text-sm text-slate-500">{tm('brand.pvSelected')}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <div className="flex justify-between gap-3">
              <span className="font-medium text-slate-900">{tm('brand.pvService2')}</span>
              <span className="font-medium text-slate-900">40 €</span>
            </div>
            <p className="mt-1 text-sm text-slate-500">{tm('brand.pvDuration')}</p>
          </div>
          <div className="w-full rounded-xl bg-blue-600 px-4 py-3 text-center font-medium text-white">{tm('brand.pvButton')}</div>
        </div>
        <Btn variant="secondary" className="w-full" onClick={() => setFull(true)}>
          {PV.open}
        </Btn>
      </div>

      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      {allowed && (
        <div className="space-y-2">
          <Btn className="w-full" busy={busy} disabled={!changed} onClick={save}>
            {tm('brand.save')}
          </Btn>
          <Btn
            variant="secondary"
            className="w-full"
            disabled={busy || JSON.stringify(form) === JSON.stringify(DEFAULT_BRAND)}
            onClick={() => {
              setHexText('');
              set({ ...DEFAULT_BRAND });
            }}
          >
            {tm('brand.reset')}
          </Btn>
        </div>
      )}
      {full && (
        <BrandPreview
          style={fullStyle}
          mode={form.mode}
          profile={media}
          emoji={form.emoji}
          name={ctx.business.name}
          onClose={() => {
            setFull(false);
            /* после возврата личного режима перерисовать маленький предпросмотр */
            setTimeout(() => setTick((n) => n + 1), 0);
          }}
        />
      )}
    </div>
  );
}
// конец файла BrandTheme.jsx
