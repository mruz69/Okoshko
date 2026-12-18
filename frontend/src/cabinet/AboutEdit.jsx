import React, { useEffect, useState } from 'react';
import { Spinner, Notice, Btn, Field } from './ui';
import { tab, aboutErr } from './aboutText';

const MAX = 500;

export default function AboutEdit({ ctx, embedded = false }) {
  const [state, setState] = useState({ loading: true, error: null, saved: { about: '', visible: true } });
  const [form, setForm] = useState({ about: '', visible: true });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const apply = (d) => {
    const v = { about: (d && d.about) || '', visible: !d || d.visible !== false };
    setState({ loading: false, error: null, saved: v });
    setForm(v);
  };

  const load = () => {
    setState({ loading: true, error: null, saved: { about: '', visible: true } });
    ctx
      .call('about_get')
      .then(apply)
      .catch((e) => setState({ loading: false, error: aboutErr(e), saved: { about: '', visible: true } }));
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
          {tab('retry')}
        </Btn>
      </div>
    );
  }

  const set = (patch) => {
    setMsg(null);
    setForm({ ...form, ...patch });
  };
  const changed = form.about !== state.saved.about || form.visible !== state.saved.visible;

  const save = async () => {
    setBusy(true);
    setMsg(null);
    try {
      apply(await ctx.call('about_save', { about: form.about, visible: form.visible }));
      setMsg({ kind: 'ok', text: tab('saved') });
    } catch (e) {
      setMsg({ kind: 'error', text: aboutErr(e) });
    }
    setBusy(false);
  };

  return (
    <div className="space-y-4">
      {!embedded && <h1 className="text-lg font-semibold">{tab('title')}</h1>}
      <p className="text-sm text-slate-600">{tab('intro')}</p>
      <Field label={tab('label')} hint={`${tab('hint')} (${form.about.length}/${MAX})`}>
        <textarea
          className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900"
          rows={6}
          maxLength={MAX}
          value={form.about}
          onChange={(e) => set({ about: e.target.value })}
        />
      </Field>
      <label className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-900">
        <input type="checkbox" className="h-5 w-5" checked={form.visible} onChange={(e) => set({ visible: e.target.checked })} />
        {tab('visible')}
      </label>
      {!form.visible && <p className="text-xs text-slate-500">{tab('hiddenNote')}</p>}
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      <Btn className="w-full" busy={busy} disabled={!changed} onClick={save}>
        {tab('save')}
      </Btn>
    </div>
  );
}
// конец файла AboutEdit.jsx
