import React, { useEffect, useMemo, useRef, useState } from 'react';
import WebApp from '@twa-dev/sdk';
import QRCode from 'qrcode';
import { t, clientLink, copyText, openUrl } from './lib';
import { Btn } from './ui';
import { safeImageUrl } from '../lib/safeUrl.js';
import { normalizeBrand, brandAccentHex } from '../lib/brand.js';

const TEMPLATES = [
  { id: 'classic', label: 'Классический', hint: 'Чистый и лаконичный' },
  { id: 'dots', label: 'Мягкие формы', hint: 'Округлый QR и светлый фон' },
  { id: 'brand', label: 'Цвет бренда', hint: 'В фирменной палитре' },
  { id: 'logo', label: 'С логотипом', hint: 'Ваш знак в центре кода' },
  { id: 'poster', label: 'Постер', hint: 'Фон и слоган мастера' },
];

const PALETTES = {
  classic: { bg: '#f4f1ed', card: '#ffffff', ink: '#111827', accent: '#e8e1d8' },
  dots: { bg: '#e9f1f5', card: '#ffffff', ink: '#152c3a', accent: '#c9dce6' },
  brand: { bg: '#e9e9ef', card: '#ffffff', ink: '#172033', accent: '#d7d9e5' },
  logo: { bg: '#182235', card: '#ffffff', ink: '#111827', accent: '#34445d' },
  poster: { bg: '#f5e8e4', card: '#ffffff', ink: '#24212a', accent: '#e8c9c0' },
};

function roundedRect(ctx, x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function loadLogo(url) {
  if (!url) return Promise.resolve(null);
  return new Promise((resolve) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.referrerPolicy = 'no-referrer';
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = url;
  });
}

async function drawQr(canvas, { link, name, template, brandColor, logoUrl, slogan }) {
  const qr = QRCode.create(link, { errorCorrectionLevel: 'H' });
  const count = qr.modules.size;
  const scale = 4;
  const width = 900;
  const height = template === 'poster' ? 1160 : 1040;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas_unavailable');

  const palette = { ...PALETTES[template], ...(template === 'brand' ? { bg: brandColor } : {}) };
  const bg = template === 'brand' ? brandColor : palette.bg;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Декоративные формы находятся за белой карточкой и не пересекаются с тихой зоной QR.
  ctx.globalAlpha = template === 'logo' ? 0.18 : 0.28;
  ctx.fillStyle = template === 'brand' ? '#ffffff' : palette.accent;
  ctx.beginPath(); ctx.arc(80, 120, 150, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(850, 900, 210, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;

  const cardX = 82;
  const cardY = template === 'poster' ? 105 : 72;
  const cardW = 736;
  const cardH = template === 'poster' ? 900 : 860;
  roundedRect(ctx, cardX, cardY, cardW, cardH, 54, '#ffffff');

  ctx.textAlign = 'center';
  ctx.fillStyle = palette.ink;
  ctx.font = '600 30px system-ui, sans-serif';
  ctx.fillText(name || 'Онлайн-запись', width / 2, cardY + 68, 650);
  ctx.fillStyle = '#687386';
  ctx.font = '400 20px system-ui, sans-serif';
  ctx.fillText('ОНЛАЙН-ЗАПИСЬ', width / 2, cardY + 105);

  const qrSide = 600;
  const moduleSize = qrSide / (count + 8);
  const qrX = (width - qrSide) / 2;
  const qrY = cardY + 142;
  roundedRect(ctx, qrX - 18, qrY - 18, qrSide + 36, qrSide + 36, 24, '#ffffff');
  ctx.fillStyle = template === 'brand' ? '#172033' : palette.ink;

  for (let y = 0; y < count; y += 1) {
    for (let x = 0; x < count; x += 1) {
      if (!qr.modules.data[y * count + x]) continue;
      const px = qrX + (x + 4) * moduleSize;
      const py = qrY + (y + 4) * moduleSize;
      if (template === 'dots') {
        ctx.beginPath();
        ctx.arc(px + moduleSize / 2, py + moduleSize / 2, moduleSize * 0.43, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(px, py, moduleSize + 0.7, moduleSize + 0.7);
      }
    }
  }

  let logoLoaded = true;
  if (template === 'logo') {
    const logo = await loadLogo(logoUrl);
    if (logo) {
      const logoSize = 112;
      const logoX = width / 2 - logoSize / 2;
      const logoY = qrY + qrSide / 2 - logoSize / 2;
      roundedRect(ctx, logoX - 15, logoY - 15, logoSize + 30, logoSize + 30, 22, '#ffffff');
      ctx.save();
      roundedRect(ctx, logoX, logoY, logoSize, logoSize, 16, '#ffffff');
      ctx.clip();
      const ratio = Math.max(logoSize / logo.width, logoSize / logo.height);
      const drawW = logo.width * ratio;
      const drawH = logo.height * ratio;
      ctx.drawImage(logo, logoX + (logoSize - drawW) / 2, logoY + (logoSize - drawH) / 2, drawW, drawH);
      ctx.restore();
    } else {
      logoLoaded = false;
    }
  }

  const footerY = cardY + cardH - 100;
  ctx.fillStyle = palette.ink;
  ctx.font = '700 34px system-ui, sans-serif';
  ctx.fillText((slogan || 'Запишитесь онлайн').trim().slice(0, 44), width / 2, footerY, 640);
  ctx.fillStyle = '#77808d';
  ctx.font = '400 18px system-ui, sans-serif';
  ctx.fillText('Наведите камеру телефона на QR-код', width / 2, footerY + 42, 640);
  return { logoLoaded };
}

/* QR генерируется локально, без сторонних сервисов. PNG экспортируется через canvas. */
export default function Share({ slug, name, ctx }) {
  const link = clientLink(slug);
  const canvasRef = useRef(null);
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(false);
  const [template, setTemplate] = useState('classic');
  const [logoUrl, setLogoUrl] = useState(null);
  const [logoLoaded, setLogoLoaded] = useState(true);
  const [brandColor, setBrandColor] = useState('#38536b');
  const [slogan, setSlogan] = useState('Запишитесь онлайн');
  const [renderState, setRenderState] = useState('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    if (ctx && typeof ctx.call === 'function') {
      ctx.call('profile_get').then((data) => {
        if (active) setLogoUrl(safeImageUrl(data && data.profile && data.profile.logo_url));
      }).catch(() => {});
      ctx.call('brand_get').then((data) => {
        if (active) setBrandColor(brandAccentHex(normalizeBrand(data && data.theme)));
      }).catch(() => {});
    }
    return () => { active = false; };
  }, [slug]);

  useEffect(() => {
    if (!open || !canvasRef.current) return undefined;
    let active = true;
    setRenderState('loading');
    drawQr(canvasRef.current, { link, name, template, brandColor, logoUrl, slogan })
      .then(({ logoLoaded: loaded }) => {
        if (!active) return;
        setLogoLoaded(loaded);
        setRenderState('ready');
      })
      .catch(() => {
        if (active) setRenderState('error');
      });
    return () => { active = false; };
  }, [open, link, name, template, brandColor, logoUrl, slogan]);

  const copy = async () => {
    setCopied(await copyText(link));
    window.setTimeout(() => setCopied(false), 2000);
  };
  const share = () => openUrl(`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(t('share.text', { name }))}`);

  const download = async () => {
    const canvas = canvasRef.current;
    if (!canvas || renderState !== 'ready') {
      setMessage('QR-код ещё готовится. Попробуйте через секунду.');
      return;
    }
    try {
      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob((file) => file ? resolve(file) : reject(new Error('png_export_failed')), 'image/png');
      });
      const fileName = `${slug || 'slotly'}-qr.png`;
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = fileName;
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
      setMessage('PNG подготовлен. Если Telegram не начал загрузку, нажмите «Поделиться» и сохраните изображение.');
    } catch (error) {
      setMessage('Не удалось сохранить файл автоматически. Попробуйте поделиться QR-кодом.');
    }
  };

  const shareImage = async () => {
    const canvas = canvasRef.current;
    if (!canvas || renderState !== 'ready') return;
    try {
      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob((file) => file ? resolve(file) : reject(new Error('png_export_failed')), 'image/png');
      });
      const file = new File([blob], `${slug || 'slotly'}-qr.png`, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
        await navigator.share({ files: [file], title: `QR-код — ${name}` });
      } else {
        await download();
      }
    } catch (error) {
      setMessage('Не удалось открыть системное меню отправки на этом устройстве.');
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
      <Btn variant="secondary" className="w-full" onClick={() => { setOpen(true); setMessage(''); }}>
        Получить QR-код
      </Btn>

      {open && (
        <div className="fixed inset-0 z-[80] flex items-end bg-slate-950/55" onClick={() => setOpen(false)}>
          <section
            role="dialog"
            aria-modal="true"
            aria-label="QR-код для записи"
            className="max-h-[94vh] w-full overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-slate-200" />
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">QR-код для клиентов</h2>
                <p className="mt-1 text-xs text-slate-500">Выберите оформление и добавьте свой слоган.</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="rounded-full px-3 py-2 text-sm font-medium text-slate-600">Закрыть</button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {TEMPLATES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => { setTemplate(item.id); setMessage(''); }}
                  aria-pressed={template === item.id}
                  className={`rounded-xl border-2 px-3 py-2.5 text-left transition-colors ${template === item.id ? 'border-slate-700 bg-slate-50 text-slate-900' : 'border-slate-200 text-slate-600'}`}
                >
                  <span className="block text-sm font-semibold">{item.label}</span>
                  <span className="mt-0.5 block text-[11px] leading-snug opacity-70">{item.hint}</span>
                </button>
              ))}
            </div>

            <label className="mt-4 block text-xs font-medium text-slate-600">
              Подпись под QR-кодом
              <input
                value={slogan}
                onChange={(event) => setSlogan(event.target.value.slice(0, 44))}
                maxLength={44}
                placeholder="Например: Твоя красота начинается здесь"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none focus:border-slate-500"
              />
            </label>

            <div className="relative mt-4 overflow-hidden rounded-2xl bg-slate-100 p-2">
              <canvas
                ref={canvasRef}
                aria-label={`Предпросмотр QR-кода для записи к ${name}`}
                className={`mx-auto h-auto w-full max-w-[330px] rounded-xl ${renderState === 'ready' ? '' : 'opacity-30'}`}
              />
              {renderState === 'loading' && <div className="absolute inset-0 flex items-center justify-center text-sm font-medium text-slate-600">Готовим QR-код…</div>}
              {renderState === 'error' && <div className="absolute inset-0 flex items-center justify-center text-sm text-red-600">Не удалось создать QR-код.</div>}
            </div>
            {template === 'logo' && !logoUrl && <p className="mt-2 text-center text-xs text-amber-700">Логотип не найден в профиле. Можно загрузить его в разделе «Медиа».</p>}
            {template === 'logo' && logoUrl && !logoLoaded && renderState === 'ready' && <p className="mt-2 text-center text-xs text-amber-700">Не удалось загрузить логотип в QR. Проверьте публичную ссылку на изображение.</p>}
            {message && <p className="mt-2 text-center text-xs text-slate-500">{message}</p>}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Btn className="w-full" onClick={download} disabled={renderState !== 'ready'}>Скачать PNG</Btn>
              <Btn variant="secondary" className="w-full" onClick={shareImage} disabled={renderState !== 'ready'}>Поделиться</Btn>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
