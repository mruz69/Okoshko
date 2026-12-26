import React, { useEffect, useState } from 'react';
import { Spinner, Notice, Btn, Badge, Field, Input } from './ui';
import { tm, errMsg } from './moreText';
import FontSelect from './FontSelect';
import ColorPicker from './ColorPicker';
import BrandPreview, { PV } from './BrandPreview';
import MediaEditor from './MediaEditor';
import { SCHEMES, accentVars, isHex, readableAccent } from '../lib/accent.js';
import { DEFAULT_BRAND, RADII, FONTS, MODES, normalizeBrand, brandAccentHex, brandTextColor } from '../lib/brand.js';
import { formatMoney } from '../lib/format.js';

const RADIUS_KEYS = ['sharp', 'normal', 'round'];

/* Строки режима лежат здесь, чтобы не трогать moreText.js */
const MODE_TEXT = {
  title: 'Режим',
  auto: 'Авто',
  light: 'Светлая',
  dark: 'Тёмная',
  hint: 'Авто: по теме Telegram у клиента. Светлая или Тёмная: этот режим включится у всех клиентов при открытии записи. Выбранный режим виден в обоих предпросмотрах.',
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

export default function BrandTheme({ ctx, embedded = false }) {
  const [state, setState] = useState({ loading: true, error: null, allowed: false, saved: null });
  const [form, setForm] = useState(DEFAULT_BRAND);
  const [hexText, setHexText] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [full, setFull] = useState(false);
  const [media, setMedia] = useState({});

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
  /* Режим бизнеса: предпросмотры показывают его, а не режим устройства */
  const pageDark = document.documentElement.classList.contains('dark');
  const dark = form.mode === 'dark' ? true : form.mode === 'light' ? false : pageDark;
  const textAdjusted = !!form.text && brandTextColor(form, dark) !== form.text.toLowerCase();
  const modeClass = form.mode === 'dark' ? 'force-dark' : form.mode === 'light' ? 'force-light' : '';
  const previewText = dark ? 'var(--brand-text-dark)' : 'var(--brand-text-light)';
  const r = RADII[form.radius];
  const previewStyle = {
    ...accentVars(hex, dark),
    '--r-lg': r[0],
    '--r-xl': r[1],
    '--r-2xl': r[2],
    '--brand-text-light': brandTextColor(form, false),
    '--brand-text-dark': brandTextColor(form, true),
    /* Keep preview surfaces in the same forced mode as its text, even when the owner device uses the opposite mode. */
    '--slotly-paper': dark ? '#171615' : '#fbf7f2',
    '--slotly-card': dark ? 'rgba(43,41,39,.92)' : 'rgba(255,255,255,.78)',
    '--slotly-line': dark ? '#49423d' : '#e8ddd3',
    '--slotly-ink': dark ? '#f5eee7' : '#302723',
    '--slotly-muted': dark ? '#b7aaa0' : '#81736b',
    '--font-sans': FONTS[form.font],
    fontFamily: FONTS[form.font],
  };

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
        {!embedded && <h1 className="text-lg font-semibold">{tm('brand.title')}</h1>}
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
          <ColorPicker value={form.scheme === 'custom' ? form.accent : rawHex} onChange={pickCustom} label={tm('brand.custom')} />
          {darkened && <p className="text-xs text-slate-500">{tm('brand.darkened')}</p>}
          <div className="space-y-2 pt-2">
            <h3 className="text-sm font-semibold text-slate-700">Цвет текста</h3>
            <ColorPicker kind="text" value={form.text || '#111827'} onChange={(value) => set({ text: value })} label="Цвет текста" />
            {textAdjusted && <p className="text-xs text-amber-700">Для текущей темы цвет автоматически заменяется на контрастный, чтобы сохранить читаемость.</p>}
          </div>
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
          <FontSelect value={form.font} onChange={(k) => set({ font: k })} />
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
        <div className={`slotly-client space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 ${modeClass}`} style={previewStyle}>
          <div className="text-lg font-bold" style={{ color: previewText }}>
            {form.emoji ? form.emoji + ' ' : ''}
            {ctx.business.name}
          </div>
          <div className="rounded-xl border p-3" style={{ borderColor: "var(--slotly-accent)", backgroundColor: "color-mix(in srgb, var(--slotly-accent) 10%, var(--slotly-paper))" }}>
            <div className="flex justify-between gap-3">
              <span className="font-medium" style={{ color: previewText }}>{tm('brand.pvService1')}</span>
              <span className="font-medium" style={{ color: previewText }}>{formatMoney(25, ctx.business.currency)}</span>
            </div>
            <p className="mt-1 text-sm" style={{ color: "var(--slotly-muted)" }}>{tm('brand.pvSelected')}</p>
          </div>
          <div className="rounded-xl border p-3" style={{ borderColor: "var(--slotly-line)", background: "var(--slotly-card)" }}>
            <div className="flex justify-between gap-3">
              <span className="font-medium" style={{ color: previewText }}>{tm('brand.pvService2')}</span>
              <span className="font-medium" style={{ color: previewText }}>{formatMoney(40, ctx.business.currency)}</span>
            </div>
            <p className="mt-1 text-sm" style={{ color: "var(--slotly-muted)" }}>{tm('brand.pvDuration')}</p>
          </div>
          <div className="w-full rounded-xl px-4 py-3 text-center font-medium text-white" style={{ backgroundColor: "var(--slotly-accent)" }}>{tm('brand.pvButton')}</div>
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
          style={previewStyle}
          mode={form.mode}
          dark={dark}
          profile={media}
          emoji={form.emoji}
          name={ctx.business.name}
          currency={ctx.business.currency}
          onClose={() => setFull(false)}
        />
      )}
    </div>
  );
}
// конец файла BrandTheme.jsx
