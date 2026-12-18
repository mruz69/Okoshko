import React, { useEffect, useState } from 'react';
import { Spinner, Notice, Btn } from './ui';
import { tmd, mediaErr } from './mediaText';
import { mediaCall, prepareImage } from './mediaApi';
import { safeImageUrl } from '../lib/safeUrl.js';
import Icon from '../components/Icon.jsx';

function Slot({ kind, url, busy, onPick, onRemove }) {
  const round = kind === 'logo';
  const size = round ? 'h-16 w-16 rounded-full' : 'h-16 w-32 rounded-xl';
  const imageUrl = safeImageUrl(url);
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium text-slate-700">{tmd(kind)}</h3>
      <div className="flex items-center gap-3">
        {imageUrl ? (
          <img src={imageUrl} alt="" referrerPolicy="no-referrer" className={`${size} object-cover`} />
        ) : (
          <div className={`flex items-center justify-center bg-slate-100 text-slate-400 ${size}`}><Icon name="image" size={22} /></div>
        )}
        <div className="flex flex-col gap-2">
          <label className={`inline-flex items-center justify-center rounded-xl bg-slate-100 px-4 py-2 text-sm font-medium text-slate-900 ${busy ? 'pointer-events-none opacity-50' : ''}`}>
            {busy ? tmd('uploading') : imageUrl ? tmd('replace') : tmd('choose')}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              disabled={busy}
              onChange={(e) => {
                const f = e.target.files && e.target.files[0];
                e.target.value = '';
                if (f) onPick(f);
              }}
            />
          </label>
          {imageUrl ? (
            <Btn variant="secondary" disabled={busy} onClick={onRemove}>
              {tmd('remove')}
            </Btn>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/* Логотип и обложка бизнеса. onProfile отдаёт актуальный профиль наружу (для предпросмотра). */
export default function MediaEditor({ ctx, onProfile }) {
  const [state, setState] = useState({ loading: true, error: null });
  const [profile, setProfile] = useState({});
  const [busy, setBusy] = useState(null);
  const [msg, setMsg] = useState(null);

  const load = () => {
    setState({ loading: true, error: null });
    ctx
      .call('profile_get')
      .then((d) => {
        setProfile((d && d.profile) || {});
        setState({ loading: false, error: null });
      })
      .catch((e) => setState({ loading: false, error: mediaErr(e) }));
  };

  useEffect(() => {
    load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (onProfile) onProfile(profile);
  }, [profile]); // eslint-disable-line react-hooks/exhaustive-deps

  if (state.loading) return <Spinner />;
  if (state.error) {
    return (
      <div className="space-y-3">
        <Notice kind="error">{state.error}</Notice>
        <Btn className="w-full" onClick={load}>
          {tmd('retry')}
        </Btn>
      </div>
    );
  }

  const run = async (kind, fn) => {
    setBusy(kind);
    setMsg(null);
    try {
      const d = await fn();
      setProfile((d && d.profile) || {});
    } catch (e) {
      setMsg({ kind: 'error', text: mediaErr(e) });
    }
    setBusy(null);
  };
  const upload = (kind, file) =>
    run(kind, async () => {
      const data = await prepareImage(file, kind);
      return mediaCall('upload', { business_id: ctx.business.id, kind, data });
    });
  const remove = (kind) => run(kind, () => mediaCall('remove', { business_id: ctx.business.id, kind }));

  return (
    <div className="space-y-3">
      <h2 className="text-sm font-semibold text-slate-500">{tmd('title')}</h2>
      <p className="text-xs text-slate-500">{tmd('intro')}</p>
      <Slot kind="logo" url={profile.logo_url} busy={busy === 'logo'} onPick={(f) => upload('logo', f)} onRemove={() => remove('logo')} />
      <Slot kind="cover" url={profile.cover_url} busy={busy === 'cover'} onPick={(f) => upload('cover', f)} onRemove={() => remove('cover')} />
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
    </div>
  );
}
// конец файла MediaEditor.jsx
