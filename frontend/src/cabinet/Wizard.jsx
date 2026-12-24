import React, { useEffect, useState } from 'react';
import { t, ownerApi, slugify, deviceTimezone, clientLink } from './lib';
import { Notice, Btn, Field, Input, Select, WeekEditor, defaultWeek, weekToApi } from './ui';
import Share from './Share';
import { twz, wizErr } from './wizardText';

const TZS = ['Europe/Minsk', 'Europe/Moscow', 'Europe/Kiev', 'Europe/Vilnius', 'Europe/Riga', 'Europe/Tallinn', 'Europe/Warsaw', 'Europe/Berlin', 'Europe/London', 'Asia/Tbilisi', 'Asia/Yerevan', 'Asia/Almaty', 'Asia/Tashkent', 'Asia/Dubai'];
const CURS = ['BYN', 'RUB', 'UAH', 'KZT', 'PLN', 'EUR', 'USD', 'GEL', 'UZS'];
const CUR_BY_TZ = { 'Europe/Minsk': 'BYN', 'Europe/Moscow': 'RUB', 'Europe/Kiev': 'UAH', 'Europe/Warsaw': 'PLN', 'Asia/Almaty': 'KZT', 'Asia/Tbilisi': 'GEL', 'Asia/Tashkent': 'UZS' };
const DURS = [15, 20, 30, 45, 60, 75, 90, 120, 150, 180, 240];

const presetKey = (p) => p.code ?? p.vertical ?? p.key ?? p.slug ?? p.id;
const presetTitle = (p) => p.title ?? p.name ?? p.label ?? String(presetKey(p));
const tzLabel = (v) => {
  const s = t('tz.' + v);
  return s.startsWith('tz.') ? v : s;
};
const cleanSlug = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40);

const timeMinutes = (value) => {
  if (!/^([01]\\d|2[0-3]):[0-5]\\d$/.test(String(value || ''))) return null;
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
};

function validateWeek(schedule) {
  const active = Object.values(schedule || {}).filter((day) => day && day.on);
  if (!active.length) return 'week_no_working_days';
  for (const day of active) {
    const start = timeMinutes(day.start);
    const end = timeMinutes(day.end);
    if (start === null || end === null || start >= end) return 'week_invalid_work_hours';
    if (day.br) {
      const breakStart = timeMinutes(day.bs);
      const breakEnd = timeMinutes(day.be);
      if (breakStart === null || breakEnd === null || breakStart >= breakEnd || breakStart < start || breakEnd > end) {
        return 'week_invalid_break';
      }
    }
  }
  return null;
}

function toRows(list) {
  const rows = (Array.isArray(list) ? list : [])
    .map((s) => ({ title: s.title ?? s.name ?? '', price: String(s.price ?? s.price_from ?? 0), dur: Number(s.duration_minutes ?? s.duration ?? 60) }))
    .filter((r) => r.title);
  return rows.length ? rows : [{ title: '', price: '0', dur: 60 }];
}

function Steps({ n }) {
  return (
    <div className="pb-2">
      <div className="flex gap-1.5">
        {[1, 2, 3, 4, 5, 6, 7].map((i) => (
          <div key={i} className={`h-1.5 flex-1 rounded-full ${i <= n ? 'bg-blue-600' : 'bg-slate-200'}`} />
        ))}
      </div>
      <div className="mt-1 text-xs text-slate-500">{twz('steps', { n })}</div>
    </div>
  );
}

export default function Wizard({ presets, resume, onDone, onCancel }) {
  const [step, setStep] = useState(resume ? 5 : 1);
  const [preset, setPreset] = useState(null);
  const [name, setName] = useState(resume ? resume.name : '');
  const initTz = TZS.includes(deviceTimezone()) ? deviceTimezone() : 'Europe/Minsk';
  const [tz, setTz] = useState(resume ? resume.timezone : initTz);
  const [cur, setCur] = useState(resume ? resume.currency : CUR_BY_TZ[initTz] || 'EUR');
  const [slug, setSlug] = useState('');
  const [slugSt, setSlugSt] = useState({ s: 'idle' });
  const [biz, setBiz] = useState(resume ? { business_id: resume.business_id, slug: resume.slug, trial: false } : null);
  const [rows, setRows] = useState(resume ? toRows(resume.sample_services) : []);
  const [week, setWeek] = useState(defaultWeek);
  const [days, setDays] = useState(resume ? resume.inactive_days : 90);
  const [ack, setAck] = useState(false);
  const [finished, setFinished] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const guard = async (fn) => {
    setBusy(true);
    setErr('');
    try {
      await fn();
    } catch (e) {
      setErr(wizErr(e));
    } finally {
      setBusy(false);
    }
  };

  /* живая проверка адреса на шаге 4 */
  useEffect(() => {
    if (step !== 4) return undefined;
    if (slug.length < 3) {
      setSlugSt({ s: 'idle' });
      return undefined;
    }
    let dead = false;
    setSlugSt({ s: 'checking' });
    const h = setTimeout(async () => {
      try {
        const r = await ownerApi('slug_available', { slug });
        if (!dead) setSlugSt(r.available ? { s: 'ok' } : { s: 'bad', reason: r.reason, suggestion: r.suggestion });
      } catch (e) {
        if (!dead) setSlugSt({ s: 'idle' });
      }
    }, 450);
    return () => {
      dead = true;
      clearTimeout(h);
    };
  }, [slug, step]);

  const setRow = (i, patch) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  /* шаг 1: вид деятельности */
  if (step === 1) {
    return (
      <div className="space-y-3">
        <Steps n={1} />
        <h1 className="text-xl font-semibold">{t('onb.welcome')}</h1>
        <p className="text-slate-600">{t('onb.pickType')}</p>
        {(presets || []).map((p) => {
          const stay = p.booking_mode === 'stay';
          return (
            <button
              key={String(presetKey(p))}
              type="button"
              disabled={stay}
              onClick={() => {
                setPreset(p);
                setRows(toRows(p.sample_services));
                setStep(2);
              }}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white p-3.5 text-left disabled:opacity-50"
            >
              <span className="font-medium text-slate-900">{presetTitle(p)}</span>
              {stay && <span className="text-xs text-slate-500">{t('onb.soon')}</span>}
            </button>
          );
        })}
        {(!presets || presets.length === 0) && <Notice kind="warn">{t('onb.noPresets')}</Notice>}
        {onCancel && (
          <Btn variant="secondary" className="w-full" onClick={onCancel}>
            {t('common.back')}
          </Btn>
        )}
      </div>
    );
  }

  /* шаг 2: название */
  if (step === 2) {
    return (
      <div className="space-y-3">
        <Steps n={2} />
        <h1 className="text-xl font-semibold">{preset ? presetTitle(preset) : ''}</h1>
        <Field label={t('onb.bizName')}>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('onb.bizNamePh')} />
        </Field>
        {err && <Notice kind="error">{err}</Notice>}
        <div className="flex gap-2">
          <Btn variant="secondary" onClick={() => setStep(1)}>
            {t('common.back')}
          </Btn>
          <Btn
            className="flex-1"
            onClick={() => {
              if (!name.trim()) return setErr(wizErr(new Error('name_required')));
              setErr('');
              setStep(3);
            }}
          >
            {t('common.next')}
          </Btn>
        </div>
      </div>
    );
  }

  /* шаг 3: часовой пояс и валюта */
  if (step === 3) {
    const tzs = TZS.includes(tz) ? TZS : [tz, ...TZS];
    return (
      <div className="space-y-3">
        <Steps n={3} />
        <h1 className="text-xl font-semibold">{twz('step3.title')}</h1>
        <p className="text-sm text-slate-600">{twz('step3.hint')}</p>
        <Field label={t('onb.timezone')}>
          <Select
            value={tz}
            onChange={(e) => {
              setTz(e.target.value);
              if (CUR_BY_TZ[e.target.value]) setCur(CUR_BY_TZ[e.target.value]);
            }}
          >
            {tzs.map((z) => (
              <option key={z} value={z}>
                {tzLabel(z)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t('onb.currency')}>
          <Select value={cur} onChange={(e) => setCur(e.target.value)}>
            {CURS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </Field>
        <div className="flex gap-2">
          <Btn variant="secondary" onClick={() => setStep(2)}>
            {t('common.back')}
          </Btn>
          <Btn
            className="flex-1"
            onClick={() => {
              if (!slug) setSlug(cleanSlug(slugify(name)));
              setErr('');
              setStep(4);
            }}
          >
            {t('common.next')}
          </Btn>
        </div>
      </div>
    );
  }

  /* шаг 4: адрес; здесь создаётся бизнес */
  if (step === 4) {
    const create = () =>
      guard(async () => {
        const c = await ownerApi('slug_available', { slug });
        if (!c.available) {
          setSlugSt({ s: 'bad', reason: c.reason, suggestion: c.suggestion });
          return;
        }
        const r = await ownerApi('create_business', { name: name.trim(), preset_key: presetKey(preset), timezone: tz, currency: cur, slug });
        setBiz(r);
        setStep(5);
      });
    return (
      <div className="space-y-3">
        <Steps n={4} />
        <h1 className="text-xl font-semibold">{twz('step4.title')}</h1>
        <p className="text-sm text-slate-600">{twz('step4.hint')}</p>
        <Field label={twz('step4.label')}>
          <Input value={slug} onChange={(e) => setSlug(cleanSlug(e.target.value))} placeholder="my-salon" />
        </Field>
        {slugSt.s === 'checking' && <p className="text-sm text-slate-500">{twz('step4.checking')}</p>}
        {slugSt.s === 'ok' && <p className="text-sm text-green-700">✓ {twz('step4.ok')}</p>}
        {slugSt.s === 'bad' && (
          <div className="space-y-2">
            <Notice kind="warn">{twz('reason.' + slugSt.reason)}</Notice>
            {slugSt.suggestion && (
              <Btn variant="secondary" className="w-full" onClick={() => setSlug(slugSt.suggestion)}>
                {twz('step4.use', { s: slugSt.suggestion })}
              </Btn>
            )}
          </div>
        )}
        {slug.length >= 3 && slugSt.s !== 'bad' && (
          <p className="break-all text-xs text-slate-500">
            {twz('step4.preview')} {clientLink(slug)}
          </p>
        )}
        {slug.length > 0 && slug.length < 3 && <Notice kind="warn">{twz('reason.invalid')}</Notice>}
        {err && <Notice kind="error">{err}</Notice>}
        <div className="flex gap-2">
          <Btn variant="secondary" onClick={() => setStep(3)}>
            {t('common.back')}
          </Btn>
          <Btn className="flex-1" busy={busy} onClick={create}>
            {t('common.next')}
          </Btn>
        </div>
      </div>
    );
  }

  /* шаг 5: услуги */
  if (step === 5) {
    const next = () => {
      const list = rows.filter((r) => r.title.trim() || Number(String(r.price).replace(',', '.')) > 0);
      if (list.length === 0) return setErr(wizErr(new Error('services_required')));
      for (const r of list) {
        if (!r.title.trim()) return setErr(wizErr(new Error('title_required')));
        const p = Number(String(r.price).replace(',', '.'));
        if (!(p >= 0) || String(r.price).trim() === '') return setErr(wizErr(new Error('price_invalid')));
      }
      setRows(list);
      setErr('');
      setStep(6);
    };
    return (
      <div className="space-y-3">
        <Steps n={5} />
        <h1 className="text-xl font-semibold">{twz('step5.title')}</h1>
        <p className="text-sm text-slate-600">{twz('step5.hint')}</p>
        {rows.map((r, i) => {
          const durs = DURS.includes(r.dur) ? DURS : [...DURS, r.dur].sort((a, b) => a - b);
          return (
            <div key={i} className="space-y-2 rounded-xl border border-slate-200 p-3">
              <Input value={r.title} onChange={(e) => setRow(i, { title: e.target.value })} placeholder={twz('step5.titlePh')} />
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <div className="mb-1 text-xs text-slate-500">{twz('step5.price', { cur })}</div>
                  <Input value={r.price} onChange={(e) => setRow(i, { price: e.target.value.replace(/[^0-9.,]/g, '').slice(0, 9) })} placeholder="0" />
                </div>
                <div className="flex-1">
                  <div className="mb-1 text-xs text-slate-500">{twz('step5.dur')}</div>
                  <Select value={String(r.dur)} onChange={(e) => setRow(i, { dur: Number(e.target.value) })}>
                    {durs.map((d) => (
                      <option key={d} value={String(d)}>
                        {d} {twz('step5.min')}
                      </option>
                    ))}
                  </Select>
                </div>
                <Btn variant="ghost" onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}>
                  {twz('step5.remove')}
                </Btn>
              </div>
            </div>
          );
        })}
        {rows.length < 30 && (
          <Btn variant="secondary" className="w-full" onClick={() => setRows((rs) => [...rs, { title: '', price: '0', dur: 60 }])}>
            {twz('step5.add')}
          </Btn>
        )}
        {err && <Notice kind="error">{err}</Notice>}
        <Btn className="w-full" onClick={next}>
          {t('common.next')}
        </Btn>
      </div>
    );
  }

  /* шаг 6: рабочее время */
  if (step === 6) {
    return (
      <div className="space-y-3">
        <Steps n={6} />
        <h1 className="text-xl font-semibold">{twz('step6.title')}</h1>
        <p className="text-sm text-slate-600">{twz('step6.hint')}</p>
        <WeekEditor
          value={week}
          onChange={(next) => {
            setWeek(next);
            setErr('');
          }}
        />
        {err && <Notice kind="error">{err}</Notice>}
        <div className="flex gap-2">
          <Btn variant="secondary" onClick={() => setStep(5)}>
            {t('common.back')}
          </Btn>
          <Btn
            className="flex-1"
            onClick={() => {
              const issue = validateWeek(week);
              if (issue) return setErr(wizErr(new Error(issue)));
              setErr('');
              setStep(7);
            }}
          >
            {t('common.next')}
          </Btn>
        </div>
      </div>
    );
  }

  /* шаг 7: правило, согласие, завершение, ссылка */
  if (finished) {
    return (
      <div className="space-y-3">
        <Steps n={7} />
        <h1 className="text-xl font-semibold">{twz('done.title')}</h1>
        <p className="text-slate-600">{twz('done.text')}</p>
        <Share slug={biz.slug} name={name} businessId={biz.business_id} />
        {biz.trial && <div className="rounded-xl bg-green-50 p-3 text-sm text-green-900">{twz('done.trial')}</div>}
        <Btn className="w-full" onClick={() => onDone(biz.business_id)}>
          {twz('done.open')}
        </Btn>
      </div>
    );
  }
  const finish = () =>
    guard(async () => {
      const services = rows.map((r) => ({ title: r.title.trim(), price: Number(String(r.price).replace(',', '.')), duration_minutes: r.dur }));
      await ownerApi('onboarding_finish', { business_id: biz.business_id, services, week: weekToApi(week), ack: true });
      setFinished(true);
    });
  return (
    <div className="space-y-3">
      <Steps n={7} />
      <h1 className="text-xl font-semibold">{twz('step7.title')}</h1>
      <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">{twz('step7.rule', { days })}</div>
      <label className="flex items-start gap-2 text-sm text-slate-800">
        <input type="checkbox" className="mt-0.5 h-4 w-4" checked={ack} onChange={(e) => setAck(e.target.checked)} />
        <span>{twz('step7.ack')}</span>
      </label>
      {err && <Notice kind="error">{err}</Notice>}
      <div className="flex gap-2">
        <Btn variant="secondary" onClick={() => setStep(6)}>
          {t('common.back')}
        </Btn>
        <Btn className="flex-1" busy={busy} disabled={!ack} onClick={finish}>
          {twz('step7.finish')}
        </Btn>
      </div>
    </div>
  );
}
// конец файла Wizard.jsx
