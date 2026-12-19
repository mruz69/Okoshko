import { useState } from 'react';
import WebApp from '@twa-dev/sdk';
import { tc } from '../i18n/contacts.js';
import Icon from '../components/Icon.jsx';
import { safeHttpsUrl, safeImageUrl } from '../lib/safeUrl.js';

/* Шапка главной: обложка, логотип (или эмодзи), название. Картинка, которая не загрузилась, скрывается. */
export default function ProfileHeader({ name, emoji, profile }) {
  const [coverBad, setCoverBad] = useState(false);
  const [logoBad, setLogoBad] = useState(false);
  const cover = profile && !coverBad ? safeImageUrl(profile.cover_url) : null;
  const logo = profile && !logoBad ? safeImageUrl(profile.logo_url) : null;

  return (
    <header className="slotly-profile-header text-left">
      {cover ? (
        <img
          src={cover}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setCoverBad(true)}
          className="-mx-4 -mt-6 mb-0 h-36 w-[calc(100%+2rem)] object-cover"
        />
      ) : null}
      <div className={`flex min-w-0 items-start gap-3 ${cover ? 'px-4' : 'pt-0'}`}>
        {logo ? (
          <img
            src={logo}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setLogoBad(true)}
            className={`slotly-profile-logo h-20 w-20 shrink-0 rounded-full border-4 object-cover shadow-sm ${cover ? '-mt-9' : ''}`}
          />
        ) : emoji ? (
          <div className={`slotly-profile-logo flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-4 text-3xl shadow-sm ${cover ? '-mt-9' : ''}`}>{emoji}</div>
        ) : null}
        <h1 className="slotly-profile-name min-w-0 flex-1 break-words pt-1 text-left text-2xl font-semibold leading-tight">{name}</h1>
      </div>
    </header>
  );
}

function openExternal(value) {
  const url = safeHttpsUrl(value);
  if (!url) return;
  try {
    WebApp.openLink(url);
  } catch (e) {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

/* Адрес и кнопки «Позвонить», «Instagram», «Карта»: только те, что заполнены */
export function ProfileLinks({ profile }) {
  const p = profile || {};
  const items = [];
  const phone = String(p.phone || '').replace(/[^+\d]/g, '');
  const instagram = String(p.instagram || '').trim().replace(/^@/, '');
  if (phone && /^\+?\d{3,20}$/.test(phone)) items.push({ key: 'call', icon: 'phone', href: 'tel:' + phone });
  if (/^[A-Za-z0-9._]{1,30}$/.test(instagram)) items.push({ key: 'instagram', icon: 'instagram', url: 'https://instagram.com/' + instagram });
  const mapUrl = safeHttpsUrl(p.map_url);
  if (mapUrl) items.push({ key: 'map', icon: 'pin', url: mapUrl });
  if (!p.address && !items.length) return null;

  const cls = 'slotly-contact-tile flex-1 min-w-0 rounded-xl border py-3 px-2 text-center text-sm font-medium transition-colors';
  return (
    <section className="space-y-2">
      {p.address ? <p className="text-center text-sm text-gray-500">{p.address}</p> : null}
      {items.length ? (
        <div className="flex gap-2">
          {items.map((it) =>
            it.href ? (
              <a key={it.key} href={it.href} className={cls}>
                <span className="flex flex-col items-center gap-1"><Icon name={it.icon} size={20} /><span>{tc(it.key)}</span></span>
              </a>
            ) : (
              <button key={it.key} type="button" onClick={() => openExternal(it.url)} className={cls}>
                <span className="flex flex-col items-center gap-1"><Icon name={it.icon} size={20} /><span>{tc(it.key)}</span></span>
              </button>
            )
          )}
        </div>
      ) : null}
    </section>
  );
}
// конец файла ProfileHeader.jsx
