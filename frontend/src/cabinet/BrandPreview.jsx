import React, { useEffect } from 'react';
import { Btn } from './ui';
import { tm } from './moreText';
import { setForcedMode } from '../lib/theme.js';
import Icon from '../components/Icon.jsx';
import { safeImageUrl } from '../lib/safeUrl.js';
import { formatMoney } from '../lib/format.js';

/* Строки предпросмотра лежат здесь, чтобы не трогать moreText.js */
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

/* Клиентский вид на весь экран. style приходит из BrandTheme (цвета, скругления, шрифт). */
export default function BrandPreview({ style, emoji, name, profile, mode, currency, onClose }) {
  /* Пока предпросмотр открыт, режим бизнеса действует на весь экран; при закрытии возвращается личный */
  useEffect(() => {
    setForcedMode(mode === 'light' || mode === 'dark' ? mode : null);
    return () => setForcedMode(null);
  }, [mode]);
  const noteMode = mode === 'light' ? PV.noteLight : mode === 'dark' ? PV.noteDark : PV.noteAuto;
  const cover = safeImageUrl(profile && profile.cover_url);
  const logo = safeImageUrl(profile && profile.logo_url);
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-white" style={style}>
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-2" style={{ paddingTop: 'max(0.5rem, env(safe-area-inset-top))' }}>
        <p className="text-xs text-slate-500">
          {PV.note}
          {noteMode}
        </p>
        <Btn variant="secondary" onClick={onClose}>
          {PV.close}
        </Btn>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4">
        <div className="text-center">
          {cover ? <img src={cover} alt="" referrerPolicy="no-referrer" className="h-28 w-full rounded-2xl object-cover" /> : null}
          {logo ? (
            <img src={logo} alt="" referrerPolicy="no-referrer" className={`mx-auto h-16 w-16 rounded-full border-4 border-white bg-white object-cover ${cover ? '-mt-8' : 'mb-2'}`} />
          ) : emoji ? (
            <div className="mb-1 text-3xl">{emoji}</div>
          ) : null}
          <div className="text-xl font-bold text-slate-900">{name}</div>
        </div>
        <div className="rounded-xl border border-blue-600 bg-blue-50 p-3">
          <div className="flex justify-between gap-3">
            <span className="font-medium text-slate-900">{tm('brand.pvService1')}</span>
            <span className="font-medium text-slate-900">{formatMoney(25, currency)}</span>
          </div>
          <p className="mt-1 text-sm text-slate-500">{tm('brand.pvSelected')}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <div className="flex justify-between gap-3">
            <span className="font-medium text-slate-900">{tm('brand.pvService2')}</span>
            <span className="font-medium text-slate-900">{formatMoney(40, currency)}</span>
          </div>
          <p className="mt-1 text-sm text-slate-500">{tm('brand.pvDuration')}</p>
        </div>
      </div>

      <div className="space-y-2 border-t border-slate-200 bg-white p-3">
        <div className="flex items-center justify-between text-sm text-slate-700">
          <span>{PV.total} · {formatMoney(25, currency)}</span>
        </div>
        <div className="w-full rounded-xl bg-blue-600 px-4 py-3 text-center font-medium text-white">{tm('brand.pvButton')}</div>
      </div>

      <div className="flex border-t border-slate-200 bg-white" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {PV.tabs.map((label, i) => (
          <div key={label} className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] ${i === PV.activeTab ? 'font-semibold text-blue-600' : 'text-slate-500'}`}>
            <Icon name={PV.icons[i]} size={20} />
            <span>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
// конец файла BrandPreview.jsx
