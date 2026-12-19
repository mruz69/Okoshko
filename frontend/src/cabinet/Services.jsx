import React, { useState } from 'react';
import { t, errorText, money, dur } from './lib';
import { Notice, Btn, Sheet, Field, Input, TextArea, Select, Badge } from './ui';
import { mediaCall, prepareImage } from './mediaApi';
import { mediaErr } from './mediaText';
import { safeImageUrl } from '../lib/safeUrl.js';
import Icon from '../components/Icon.jsx';

const DURATIONS = [15, 20, 30, 45, 60, 75, 90, 105, 120, 150, 180, 240, 300, 360, 480];
const BUFFERS = [0, 5, 10, 15, 20, 30, 45, 60];

export function ServiceForm({ service, ctx, onSave, onClose, saveLabel }) {
  const s = service || {};
  const [title, setTitle] = useState(s.title || '');
  const [desc, setDesc] = useState(s.description || '');
  const [price, setPrice] = useState(s.price !== undefined && s.price !== null ? String(s.price) : '');
  const [d, setD] = useState(String(s.duration_minutes || 60));
  const [buf, setBuf] = useState(String(s.buffer_minutes || 0));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [savedId, setSavedId] = useState(s.id || null);
  const [imageUrl, setImageUrl] = useState(s.image_url || '');
  const [mediaBusy, setMediaBusy] = useState(false);
  const [mediaError, setMediaError] = useState('');
  const durs = DURATIONS.includes(Number(d)) ? DURATIONS : [...DURATIONS, Number(d)].sort((a, b) => a - b);
  const bufs = BUFFERS.includes(Number(buf)) ? BUFFERS : [...BUFFERS, Number(buf)].sort((a, b) => a - b);

  const submit = async () => {
    if (busy || mediaBusy) return;
    if (!title.trim()) return setErr(t('err.title_required'));
    if (price !== '' && (!Number.isFinite(Number(price)) || Number(price) < 0)) return setErr(t('err.invalid_price'));
    setBusy(true);
    setErr('');
    try {
      const saved = await onSave({ id: savedId || undefined, title: title.trim(), description: desc, price: price === '' ? 0 : Number(price), duration_minutes: Number(d), buffer_minutes: Number(buf) });
      if (saved && saved.id) setSavedId(saved.id);
      if (saved && Object.prototype.hasOwnProperty.call(saved, 'image_url')) setImageUrl(saved.image_url || '');
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const uploadImage = async (file) => {
    if (!savedId || mediaBusy || busy) return;
    setMediaBusy(true);
    setMediaError('');
    try {
      const data = await prepareImage(file, 'service');
      const result = await mediaCall('upload', { business_id: ctx.business.id, kind: 'service', target_id: savedId, data });
      setImageUrl((result && (result.image_url || result.url)) || '');
      try {
        await ctx.reload();
      } catch {
        // The uploaded image is already saved; keep the local preview if refresh fails.
      }
    } catch (e) {
      setMediaError(mediaErr(e));
    } finally {
      setMediaBusy(false);
    }
  };

  const removeImage = async () => {
    if (!savedId || mediaBusy) return;
    setMediaBusy(true);
    setMediaError('');
    try {
      await mediaCall('remove', { business_id: ctx.business.id, kind: 'service', target_id: savedId });
      setImageUrl('');
      try {
        await ctx.reload();
      } catch {
        // The image is already removed; keep the local empty preview if refresh fails.
      }
    } catch (e) {
      setMediaError(mediaErr(e));
    } finally {
      setMediaBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <Field label={t('svc.title')}>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('svc.title')} />
      </Field>
      <Field label={t('svc.desc')}>
        <TextArea value={desc} onChange={(e) => setDesc(e.target.value)} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t('svc.price')}>
          <Input type="number" inputMode="decimal" min="0" value={price} onChange={(e) => setPrice(e.target.value)} />
        </Field>
        <Field label={t('svc.duration')}>
          <Select value={d} onChange={(e) => setD(e.target.value)}>
            {durs.map((m) => <option key={m} value={m}>{dur(m)}</option>)}
          </Select>
        </Field>
      </div>
      <Field label={t('svc.buffer')} hint={t('svc.bufferHint')}>
        <Select value={buf} onChange={(e) => setBuf(e.target.value)}>
          {bufs.map((m) => <option key={m} value={m}>{m === 0 ? t('svc.noBuffer') : dur(m)}</option>)}
        </Select>
      </Field>
      <Field label="Изображение услуги">
        <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
          {safeImageUrl(imageUrl) ? (
            <img src={safeImageUrl(imageUrl)} alt="" referrerPolicy="no-referrer" className="h-36 w-full rounded-lg object-cover" />
          ) : (
            <div className="flex h-24 items-center justify-center rounded-lg bg-white text-slate-400"><Icon name="image" size={24} /></div>
          )}
          {savedId ? (
            <>
              <label className={`inline-flex w-full items-center justify-center rounded-xl bg-white px-4 py-3 text-sm font-medium text-slate-800 shadow-sm ${mediaBusy || busy ? 'pointer-events-none opacity-50' : ''}`}>
                {mediaBusy ? 'Загружаем…' : imageUrl ? 'Заменить изображение' : 'Загрузить с устройства'}
                <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" disabled={mediaBusy || busy} onChange={(e) => {
                  const file = e.target.files && e.target.files[0];
                  e.target.value = '';
                  if (file) uploadImage(file);
                }} />
              </label>
              {imageUrl ? <Btn variant="secondary" className="w-full" disabled={mediaBusy || busy} onClick={removeImage}>Удалить изображение</Btn> : null}
            </>
          ) : (
            <p className="text-xs text-slate-500">Сначала сохраните услугу, затем можно добавить изображение. JPEG, PNG или WebP, до 2 МБ.</p>
          )}
          {mediaError ? <Notice kind="error">{mediaError}</Notice> : null}
        </div>
      </Field>
      {err && <Notice kind="error">{err}</Notice>}
      <div className="flex gap-2 pt-1">
        {onClose && <Btn variant="secondary" className="flex-1" disabled={busy || mediaBusy} onClick={onClose}>{t('common.cancel')}</Btn>}
        <Btn className="flex-1" busy={busy || mediaBusy} onClick={submit}>{saveLabel || t('common.save')}</Btn>
      </div>
    </div>
  );
}

export default function Services({ ctx }) {
  const [edit, setEdit] = useState(null);
  const [err, setErr] = useState('');
  const cur = ctx.business.currency;
  const active = ctx.services.filter((s) => s.is_active);
  const archived = ctx.services.filter((s) => !s.is_active);

  const save = async (data) => {
    const saved = await ctx.call('service_save', data);
    await ctx.reload();
    setEdit(saved);
    return saved;
  };
  const setActive = async (s, flag) => {
    setErr('');
    try {
      await ctx.call('service_active', { id: s.id, active: flag });
      await ctx.reload();
      setEdit(null);
    } catch (e) {
      setErr(errorText(e));
    }
  };

  const row = (s) => (
    <button key={s.id} type="button" onClick={() => setEdit(s)} className={`group block w-full rounded-2xl border border-slate-200/90 bg-white p-4 text-left shadow-sm shadow-slate-950/[0.025] transition-all duration-150 hover:-translate-y-px hover:border-slate-300 hover:shadow-md hover:shadow-slate-950/[0.05] active:translate-y-0 active:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2 ${s.is_active ? '' : 'opacity-65'}`}>
      <div className="flex items-start gap-3">
        {safeImageUrl(s.image_url) ? (
          <img src={safeImageUrl(s.image_url)} alt="" referrerPolicy="no-referrer" className="h-16 w-16 shrink-0 rounded-xl object-cover" />
        ) : (
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-400"><Icon name="image" size={20} /></div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <span className="min-w-0 flex-1 font-semibold leading-5 tracking-tight text-slate-900">{s.title}</span>
            <span className="shrink-0 text-sm font-semibold tabular-nums text-slate-900">{money(s.price, cur)}</span>
          </div>
          {s.description && <p className="mt-1.5 line-clamp-2 text-sm leading-5 text-slate-500">{s.description}</p>}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
        <div className="text-xs font-medium text-slate-500">
          {dur(s.duration_minutes)}{s.buffer_minutes ? ` · + ${dur(s.buffer_minutes)} ${t('svc.bufferShort')}` : ''}
        </div>
        <Badge tone={s.is_active ? 'green' : 'slate'}>{s.is_active ? t('svc.active') : t('svc.inArchive')}</Badge>
      </div>
    </button>
  );

  return (
    <div className="slotly-owner-screen space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-950">{t('tab.services')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">{active.length} · {t('svc.active')}</p>
        </div>
        <Btn onClick={() => setEdit({})}>{t('svc.add')}</Btn>
      </div>
      {err && <Notice kind="error">{err}</Notice>}
      {active.length === 0 && <p className="rounded-2xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-500">{t('svc.empty')}</p>}
      <div className="space-y-2.5">{active.map(row)}</div>
      {archived.length > 0 && (
        <section className="space-y-2.5 pt-3">
          <div className="flex items-center gap-2 px-1 text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">
            {t('svc.archived')} <span className="h-px flex-1 bg-slate-200" /> <span className="tabular-nums">{archived.length}</span>
          </div>
          {archived.map(row)}
        </section>
      )}
      {edit && (
        <Sheet title={edit.id ? t('svc.edit') : t('svc.new')} onClose={() => setEdit(null)}>
          <ServiceForm service={edit.id ? edit : null} ctx={ctx} onSave={save} onClose={() => setEdit(null)} />
          {edit.id && (
            <div className="flex items-center gap-2 border-t border-slate-100 pt-3">
              <Badge tone={edit.is_active ? 'green' : 'slate'}>{edit.is_active ? t('svc.active') : t('svc.inArchive')}</Badge>
              <Btn variant={edit.is_active ? 'danger' : 'secondary'} className="ml-auto" onClick={() => setActive(edit, !edit.is_active)}>
                {edit.is_active ? t('svc.archive') : t('svc.restore')}
              </Btn>
            </div>
          )}
        </Sheet>
      )}
    </div>
  );
}
// конец файла Services.jsx
