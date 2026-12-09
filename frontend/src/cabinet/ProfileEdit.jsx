import React, { useEffect, useState } from 'react';
import { Spinner, Notice, Btn, Field, Input } from './ui';
import { tpf, profErr } from './profileText';

const KEYS = ['phone', 'instagram', 'address', 'map_url'];
const pick = (p) => KEYS.reduce((o, k) => ({ ...o, [k]: (p && p[k]) || '' }), {});

export default function ProfileEdit({ ctx }) {
  const [state, setState] = useState({ loading: true, error: null, saved: {} });
  const [form, setForm] = useState(pick({}));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const load = () => {
    setState({ loading: true, error: null, saved: {} });
    ctx
      .call('profile_get')
      .then((d) => {
        const p = (d && d.profile) || {};
        setState({ loading: false, error: null, saved: p });
        setForm(pick(p));
      })
      .catch((e) => setState({ loading: false, error: profErr(e), saved: {} }));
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
          {tpf('retry')}
        </Btn>
      </div>
    );
  }

  const set = (patch) => {
    setMsg(null);
    setForm({ ...form, ...patch });
  };
  const changed = JSON.stringify(form) !== JSON.stringify(pick(state.saved));

  const save = async () => {
    setBusy(true);
    setMsg(null);
    try {
      /* Отправляем весь профиль: логотип и обложка (этап 14.2.5) сохраняются как были */
      const d = await ctx.call('profile_save', { profile: { ...state.saved, ...form } });
      const p = (d && d.profile) || {};
      setState({ loading: false, error: null, saved: p });
      setForm(pick(p));
      setMsg({ kind: 'ok', text: tpf('saved') });
    } catch (e) {
      setMsg({ kind: 'error', text: profErr(e) });
    }
    setBusy(false);
  };

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-semibold">{tpf('title')}</h1>
      <p className="text-sm text-slate-600">{tpf('intro')}</p>
      <Field label={tpf('phone')} hint={tpf('phoneHint')}>
        <Input type="tel" value={form.phone} maxLength={30} placeholder="+375 29 123-45-67" onChange={(e) => set({ phone: e.target.value })} />
      </Field>
      <Field label={tpf('instagram')} hint={tpf('instagramHint')}>
        <Input value={form.instagram} maxLength={100} placeholder="olezha.bany" onChange={(e) => set({ instagram: e.target.value.trim() })} />
      </Field>
      <Field label={tpf('address')} hint={tpf('addressHint')}>
        <Input value={form.address} maxLength={200} onChange={(e) => set({ address: e.target.value })} />
      </Field>
      <Field label={tpf('map')} hint={tpf('mapHint')}>
        <Input value={form.map_url} maxLength={1000} placeholder="https://" onChange={(e) => set({ map_url: e.target.value.trim() })} />
      </Field>
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      <Btn className="w-full" busy={busy} disabled={!changed} onClick={save}>
        {tpf('save')}
      </Btn>
    </div>
  );
}
// конец файла ProfileEdit.jsx
