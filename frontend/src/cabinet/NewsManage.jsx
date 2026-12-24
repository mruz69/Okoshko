import React, { useCallback, useEffect, useState } from 'react';
import { Spinner, Notice, Btn, Badge } from './ui';
import { tnw, newsErr, postDate } from './newsText';
import { mediaCall, prepareImage } from './mediaApi';
import { mediaErr } from './mediaText';
import { safeImageUrl } from '../lib/safeUrl.js';

const EMPTY = { id: null, title: '', body: '', image_url: '', link_url: '', is_published: true };
const URL_RE = /^https:\/\/\S+$/i;
const INPUT = 'w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900';

function FieldBox({ label, hint, children }) {
  return (
    <label className="block space-y-1">
      <span className="block text-sm font-medium text-slate-700">{label}</span>
      {children}
      {hint ? <span className="block text-xs text-slate-500">{hint}</span> : null}
    </label>
  );
}

export default function NewsManage({ ctx }) {
  const [list, setList] = useState({ loading: true, error: null, items: [] });
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const [askDel, setAskDel] = useState(false);
  const [mediaBusy, setMediaBusy] = useState(false);
  const [mediaError, setMediaError] = useState(null);
  const [saved, setSaved] = useState(false);

  const load = useCallback(async () => {
    setList((s) => ({ ...s, loading: true, error: null }));
    try {
      const d = await ctx.call('posts_list', {});
      setList({ loading: false, error: null, items: (d && d.items) || [] });
    } catch (e) {
      setList((s) => ({ ...s, loading: false, error: newsErr(e) }));
    }
  }, [ctx]);

  useEffect(() => {
    load();
  }, [load]);

  function openForm(p) {
    setErr(null);
    setAskDel(false);
    setMediaError(null);
    setMediaBusy(false);
    setSaved(false);
    setForm(
      p
        ? {
            id: p.id,
            title: p.title || '',
            body: p.body || '',
            image_url: p.image_url || '',
            link_url: p.link_url || '',
            is_published: !!p.is_published,
          }
        : { ...EMPTY }
    );
  }

  function set(k, v) {
    setSaved(false);
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function save() {
    if (busy || mediaBusy) return;
    const title = form.title.trim();
    const img = form.image_url.trim();
    const link = form.link_url.trim();
    if (!title) return setErr(tnw('err.title'));
    if ((img && !URL_RE.test(img)) || (link && !URL_RE.test(link))) return setErr(tnw('err.url'));
    setBusy(true);
    setErr(null);
    try {
      const saved = await ctx.call('post_save', {
        id: form.id || undefined,
        title,
        body: form.body.trim(),
        image_url: img,
        link_url: link,
        is_published: form.is_published,
      });
      setForm((current) => ({ ...current, id: (saved && saved.id) || current.id, image_url: (saved && saved.image_url) || current.image_url }));
      setSaved(true);
      await load();
    } catch (e) {
      setErr(newsErr(e));
    }
    setBusy(false);
  }

  async function uploadImage(file) {
    if (!form || !form.id || mediaBusy || busy) return;
    setMediaBusy(true);
    setMediaError(null);
    try {
      const data = await prepareImage(file, 'post');
      const result = await mediaCall('upload', { business_id: ctx.business.id, kind: 'post', target_id: form.id, data });
      set('image_url', result && (result.image_url || result.url) || '');
      setSaved(true);
      await load();
    } catch (e) {
      setMediaError(mediaErr(e));
    } finally {
      setMediaBusy(false);
    }
  }

  async function removeImage() {
    if (!form || !form.id || mediaBusy) return;
    setMediaBusy(true);
    setMediaError(null);
    try {
      await mediaCall('remove', { business_id: ctx.business.id, kind: 'post', target_id: form.id });
      set('image_url', '');
      setSaved(true);
      await load();
    } catch (e) {
      setMediaError(mediaErr(e));
    } finally {
      setMediaBusy(false);
    }
  }

  async function remove() {
    if (busy || mediaBusy || !form || !form.id) return;
    setBusy(true);
    setErr(null);
    try {
      await ctx.call('post_delete', { id: form.id });
      setForm(null);
      setAskDel(false);
      await load();
    } catch (e) {
      setErr(newsErr(e));
    }
    setBusy(false);
  }

  if (form) {
    return (
      <div className="space-y-3">
        <h1 className="text-lg font-semibold">{form.id ? tnw('editTitle') : tnw('newTitle')}</h1>
        {err ? <Notice kind="error">{err}</Notice> : null}
        {saved ? <p className="text-xs font-medium text-emerald-700">{tnw(form.is_published ? 'savedPublished' : 'savedDraft')}</p> : null}
        <FieldBox label={tnw('f.title')}>
          <input className={INPUT} maxLength={120} value={form.title} onChange={(e) => set('title', e.target.value)} />
        </FieldBox>
        <FieldBox label={tnw('f.body')}>
          <textarea className={INPUT} rows={6} maxLength={5000} value={form.body} onChange={(e) => set('body', e.target.value)} />
        </FieldBox>
        <FieldBox label={tnw('f.image')} hint={form.id ? tnw('f.imageHint') : tnw('f.imageSaveFirst')}>
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
            {safeImageUrl(form.image_url) ? (
              <img src={safeImageUrl(form.image_url)} alt="" referrerPolicy="no-referrer" className="h-36 w-full rounded-lg object-cover" />
            ) : (
              <div className="flex h-24 items-center justify-center rounded-lg bg-white text-sm text-slate-400">{tnw('f.noImage')}</div>
            )}
            <label className={`inline-flex w-full items-center justify-center rounded-xl bg-white px-4 py-3 text-sm font-medium text-slate-800 shadow-sm ${!form.id || mediaBusy ? 'pointer-events-none opacity-50' : ''}`}>
              {mediaBusy ? tnw('f.uploading') : form.image_url ? tnw('f.replaceImage') : tnw('f.uploadImage')}
              <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" disabled={!form.id || mediaBusy || busy} onChange={(e) => {
                const file = e.target.files && e.target.files[0];
                e.target.value = '';
                if (file) uploadImage(file);
              }} />
            </label>
            {form.image_url && form.id ? <Btn variant="secondary" className="w-full" disabled={mediaBusy || busy} onClick={removeImage}>{tnw('f.removeImage')}</Btn> : null}
            {mediaError ? <Notice kind="error">{mediaError}</Notice> : null}
          </div>
        </FieldBox>
        <FieldBox label={tnw('f.link')} hint={tnw('f.urlHint')}>
          <input className={INPUT} inputMode="url" autoCapitalize="none" value={form.link_url} onChange={(e) => set('link_url', e.target.value)} />
        </FieldBox>
        <label className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-900">
          <input type="checkbox" className="h-5 w-5" checked={form.is_published} onChange={(e) => set('is_published', e.target.checked)} />
          {tnw('f.publish')}
        </label>
        <Btn className="w-full" busy={busy || mediaBusy} onClick={save}>
          {busy ? tnw('saving') : tnw('save')}
        </Btn>
        <Btn variant="secondary" className="w-full" disabled={busy || mediaBusy} onClick={() => setForm(null)}>
          {form.id ? 'Закрыть' : tnw('cancel')}
        </Btn>
        {form.id ? (
          askDel ? (
            <div className="space-y-2 rounded-xl bg-slate-50 p-3">
              <div className="text-sm text-slate-900">{tnw('deleteAsk')}</div>
              <Btn className="w-full" busy={busy} onClick={remove}>
                {tnw('deleteYes')}
              </Btn>
              <Btn variant="secondary" className="w-full" onClick={() => setAskDel(false)}>
                {tnw('deleteNo')}
              </Btn>
            </div>
          ) : (
            <Btn variant="ghost" className="w-full" onClick={() => setAskDel(true)}>
              {tnw('delete')}
            </Btn>
          )
        ) : null}
      </div>
    );
  }

  return (
    <div className="slotly-owner-screen space-y-3">
      <h1 className="text-lg font-semibold">{tnw('head')}</h1>
      <Btn className="w-full" onClick={() => openForm(null)}>
        {tnw('add')}
      </Btn>
      {list.error ? <Notice kind="error">{list.error}</Notice> : null}
      {list.loading && list.items.length === 0 ? <Spinner /> : null}
      {!list.loading && !list.error && list.items.length === 0 ? (
        <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">{tnw('empty')}</div>
      ) : null}
      <div className="space-y-2">
        {list.items.map((p) => (
          <button key={p.id} type="button" onClick={() => openForm(p)} className="block w-full rounded-xl bg-slate-50 p-3 text-left active:bg-slate-100">
            <span className="flex items-start justify-between gap-2">
              <span className="break-words text-sm font-medium text-slate-900">{p.title}</span>
              {p.is_published ? (
                <Badge tone="blue">{tnw('published')}</Badge>
              ) : (
                <span className="shrink-0 text-xs text-slate-500">{tnw('draft')}</span>
              )}
            </span>
            <span className="mt-0.5 block text-xs text-slate-500">{postDate(p.published_at || p.created_at)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
// конец файла NewsManage.jsx
