import React, { useEffect, useMemo, useState } from 'react';
import WebApp from '@twa-dev/sdk';
import QRCode from 'qrcode';
import { t, clientLink, copyText, openUrl } from './lib';
import { Btn } from './ui';
import { safeImageUrl } from '../lib/safeUrl.js';
import { normalizeBrand, brandAccentHex } from '../lib/brand.js';

const TEMPLATES = [
  { id: 'classic', label: 'Классический' },
  { id: 'dots', label: 'Точки' },
  { id: 'brand', label: 'Цвет бренда' },
  { id: 'logo', label: 'С логотипом' },
  { id: 'card', label: 'Карточка' },
];

function xml(value) {
  return String(value || '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
  }[c]));
}

function makeQrSvg(link, name, template, brandColor, logoUrl) {
  const qr = QRCode.create(link, { errorCorrectionLevel: 'H' });
  const count = qr.modules.size;
  const card = template === 'card';
  const width = 320;
  const height = card ? 390 : 320;
  const side = card ? 252 : 280;
  const cell = side / (count + 8);
  const left = (width - side) / 2;
  const top = card ? 86 : 20;
  const color = template === 'brand' ? brandColor : template === 'dots' ? '#334155' : '#111827';
  const rounded = template === 'dots';
  const cells = [];

  for (let y = 0; y < count; y += 1) {
    for (let x = 0; x < count; x += 1) {
      if (!qr.modules.data[y * count + x]) continue;
      const px = left + (x + 4) * cell;
      const py = top + (y + 4) * cell;
      if (rounded) {
        cells.push(`<circle cx="${px + cell / 2}" cy="${py + cell / 2}" r="${cell * 0.43}"/>`);
      } else {
        cells.push(`<rect x="${px}" y="${py}" width="${cell + 0.04}" height="${cell + 0.04}" />`);
      }
    }
  }

  let logo = '';
  if (template === 'logo' && logoUrl) {
    const size = cell * 8;
    const x = width / 2 - size / 2;
    const y = top + side / 2 - size / 2;
    logo = `<rect x="${x - 5}" y="${y - 5}" width="${size + 10}" height="${size + 10}" rx="10" fill="#ffffff"/><image href="${xml(logoUrl)}" x="${x}" y="${y}" width="${size}" height="${size}" preserveAspectRatio="xMidYMid slice" />`;
  }

  const title = card ? `<text x="160" y="34" text-anchor="middle" font-family="Arial,sans-serif" font-size="17" font-weight="700" fill="#111827">${xml(name)}</text><text x="160" y="58" text-anchor="middle" font-family="Arial,sans-serif" font-size="11" fill="#64748b">Запишитесь онлайн</text>` : '';
  const footer = card ? `<text x="160" y="365" text-anchor="middle" font-family="Arial,sans-serif" font-size="11" fill="#64748b">Откройте камеру и наведите на QR-код</text>` : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" rx="${card ? 22 : 12}" fill="#ffffff"/>${title}<g fill="${color}">${cells.join('')}</g>${logo}${footer}</svg>`;
}

/* QR создаётся локально в Mini App — сторонний QR-сервис не используется. */
export default function Share({ slug, name, ctx }) {
  const link = clientLink(slug);
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(false);
  const [template, setTemplate] = useState('classic');
  const [logoUrl, setLogoUrl] = useState(null);
  const [brandColor, setBrandColor] = useState('#38536b');
  const [qrError, setQrError] = useState(null);
  const [downloadMessage, setDownloadMessage] = useState('');

  useEffect(() => {
    let active = true;
    if (ctx && typeof ctx.call === 'function') {
      ctx.call('profile_get').then((d) => {
        if (active) setLogoUrl(safeImageUrl(d && d.profile && d.profile.logo_url));
      }).catch(() => {});
      ctx.call('brand_get').then((d) => {
        if (active) setBrandColor(brandAccentHex(normalizeBrand(d && d.theme)));
      }).catch(() => {});
    }
    return () => { active = false; };
  }, [slug]);

  const qrData = useMemo(() => {
    try {
      const svg = makeQrSvg(link, name, template, brandColor, logoUrl);
      return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    } catch (e) {
      return null;
    }
  }, [link, name, template, brandColor, logoUrl]);

  const copy = async () => {
    setCopied(await copyText(link));
    setTimeout(() => setCopied(false), 2000);
  };
  const share = () => openUrl(`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(t('share.text', { name }))}`);

  const download = () => {
    if (!qrData) {
      setQrError('Не удалось подготовить QR-код.');
      return;
    }
    try {
      const anchor = document.createElement('a');
      anchor.href = qrData;
      anchor.download = `${slug}-qr.svg`;
      anchor.rel = 'noopener';
      anchor.click();
      setDownloadMessage('Если загрузка не началась, откройте QR-код и сохраните изображение.');
    } catch (e) {
      setQrError('Не удалось скачать QR-код на этом устройстве.');
    }
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <Btn variant="secondary" onClick={copy}>
          {copied ? t('share.copied') : t('share.copy')}
        </Btn>
        <Btn onClick={share}>{t('share.send')}</Btn>
      </div>
      <Btn variant="secondary" className="w-full" onClick={() => { setOpen(true); setDownloadMessage(''); setQrError(null); }}>
        Получить QR-код
      </Btn>

      {open && (
        <div className="fixed inset-0 z-[80] flex items-end bg-slate-950/55" onClick={() => setOpen(false)}>
          <section
            role="dialog"
            aria-modal="true"
            aria-label="QR-код для записи"
            className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-slate-200" />
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-slate-900">QR-код для клиентов</h2>
              <button type="button" onClick={() => setOpen(false)} className="rounded-full px-3 py-2 text-sm font-medium text-slate-600">Закрыть</button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {TEMPLATES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={item.id === 'logo' && !logoUrl}
                  onClick={() => { setTemplate(item.id); setDownloadMessage(''); }}
                  aria-pressed={template === item.id}
                  className={`rounded-xl border-2 px-3 py-2.5 text-sm font-medium disabled:opacity-40 ${template === item.id ? 'border-slate-700 bg-slate-50 text-slate-900' : 'border-slate-200 text-slate-600'}`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {qrData ? (
              <div className="mt-4 flex justify-center rounded-2xl bg-slate-50 p-3">
                <img src={qrData} alt={`QR-код для записи к ${name}`} className="h-auto w-full max-w-[280px]" />
              </div>
            ) : (
              <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">Не удалось сгенерировать QR-код.</div>
            )}

            <p className="mt-3 text-center text-xs text-slate-500">Код ведёт прямо на страницу онлайн-записи {name}.</p>
            {downloadMessage && <p className="mt-2 text-center text-xs text-slate-500">{downloadMessage}</p>}
            {qrError && <p className="mt-2 text-center text-xs text-red-600">{qrError}</p>}
            <Btn className="mt-4 w-full" onClick={download} disabled={!qrData}>Скачать QR-код</Btn>
          </section>
        </div>
      )}
    </div>
  );
}
