import React, { useEffect } from 'react';
import { tm } from './moreText';
import { setForcedMode } from '../lib/theme.js';
import Icon from '../components/Icon.jsx';
import ProfileHeader from '../screens/ProfileHeader.jsx';
import { formatMoney } from '../lib/format.js';

export const PV = {
  open: 'Открыть на весь экран',
  close: 'Закрыть',
  note: 'Примерный вид записи для клиентов.',
  noteAuto: ' Режим: как на устройстве клиента (сейчас как у вас).',
  noteLight: ' Режим: светлая.',
  noteDark: ' Режим: тёмная.',
  tabs: ['Главная', 'Услуги', 'Отзывы', 'Новости', 'Мои записи'],
  icons: ['home', 'scissors', 'star', 'news', 'clipboard'],
  activeTab: 1,
  total: 'Выбрано: 1',
};

export default function BrandPreview({ style, emoji, name, profile, mode, dark, currency, onClose }) {
  useEffect(() => {
    setForcedMode(mode === 'light' || mode === 'dark' ? mode : null);
    return () => setForcedMode(null);
  }, [mode]);

  const noteMode = mode === 'light' ? PV.noteLight : mode === 'dark' ? PV.noteDark : PV.noteAuto;

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/65 p-3" style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))', paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
      <div className="slotly-client relative flex h-full max-h-[900px] w-full max-w-md flex-col overflow-hidden rounded-[2rem] border-[6px] border-slate-800 bg-white shadow-2xl" style={style} aria-label="Предпросмотр страницы записи">
        <div className="flex items-center justify-between gap-3 border-b px-4 py-3" style={{ borderColor: "var(--slotly-line)", background: "var(--slotly-paper)" }}>
          <div className="min-w-0">
            <span className="inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-white" style={{ backgroundColor: 'var(--slotly-accent)' }}>Предпросмотр</span>
            <p className="mt-1 text-xs text-slate-500">{PV.note}{noteMode}</p>
          </div>
          <button type="button" onClick={onClose} className="shrink-0 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-sm active:opacity-80" style={{ backgroundColor: "var(--slotly-accent)" }}>
            {PV.close}
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-4" style={{ background: "var(--slotly-paper)" }}>
          <ProfileHeader name={name} emoji={emoji} profile={profile} />
          <div className="rounded-xl border p-3" style={{ borderColor: "var(--slotly-accent)", backgroundColor: "color-mix(in srgb, var(--slotly-accent) 10%, var(--slotly-paper))" }}>
            <div className="flex items-start gap-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg text-slate-400" style={{ background: "var(--slotly-card)" }}><Icon name="image" size={20} /></div>
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-3">
                  <span className="font-medium" style={{ color: dark ? "var(--brand-text-dark)" : "var(--brand-text-light)" }}>{tm('brand.pvService1')}</span>
                  <span className="font-medium" style={{ color: dark ? "var(--brand-text-dark)" : "var(--brand-text-light)" }}>{formatMoney(25, currency)}</span>
                </div>
                <p className="mt-1 text-sm" style={{ color: "var(--slotly-muted)" }}>{tm('brand.pvSelected')}</p>
              </div>
            </div>
          </div>
          <div className="rounded-xl border p-3" style={{ borderColor: "var(--slotly-line)", background: "var(--slotly-card)" }}>
            <div className="flex items-start gap-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg text-slate-400" style={{ background: "var(--slotly-paper)" }}><Icon name="image" size={20} /></div>
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-3">
                  <span className="font-medium" style={{ color: dark ? "var(--brand-text-dark)" : "var(--brand-text-light)" }}>{tm('brand.pvService2')}</span>
                  <span className="font-medium" style={{ color: dark ? "var(--brand-text-dark)" : "var(--brand-text-light)" }}>{formatMoney(40, currency)}</span>
                </div>
                <p className="mt-1 text-sm" style={{ color: "var(--slotly-muted)" }}>{tm('brand.pvDuration')}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-2 border-t p-3" style={{ borderColor: "var(--slotly-line)", background: "var(--slotly-paper)" }}>
          <div className="flex items-center justify-between text-sm" style={{ color: dark ? "var(--brand-text-dark)" : "var(--brand-text-light)" }}>
            <span>{PV.total} · {formatMoney(25, currency)}</span>
          </div>
          <div className="w-full rounded-xl px-4 py-3 text-center font-medium text-white" style={{ backgroundColor: "var(--slotly-accent)" }}>{tm('brand.pvButton')}</div>
        </div>

        <div className="flex border-t" style={{ borderColor: "var(--slotly-line)", background: "var(--slotly-paper)", paddingBottom: 'env(safe-area-inset-bottom)' }}>
          {PV.tabs.map((label, i) => (
            <div key={label} className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] ${i === PV.activeTab ? 'font-semibold' : ''}`} style={{ color: i === PV.activeTab ? "var(--slotly-accent)" : "var(--slotly-muted)" }}>
              <Icon name={PV.icons[i]} size={20} />
              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
// конец файла BrandPreview.jsx
