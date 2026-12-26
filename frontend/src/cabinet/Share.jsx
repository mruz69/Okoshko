import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import WebApp from '@twa-dev/sdk';
import { t, clientLink, copyText, openUrl } from './lib';
import { Btn } from './ui';
import { safeImageUrl } from '../lib/safeUrl.js';
import { buildTelegramShareUrl } from './telegramShare.js';
import { normalizeBrand, brandAccentHex } from '../lib/brand.js';
import { edgeFunctionUrl, fetchWithTimeout, SUPABASE_ANON_KEY } from '../lib/runtimeConfig.js';
import { brandQrPalette } from './qrBrandPalette.js';

const TEMPLATES = [
  { id: 'classic', label: 'Яркие волны', hint: 'Персик, фуксия и индиго' },
  { id: 'dots', label: 'Контрастный', hint: 'Розовый, индиго и графит' },
  { id: 'brand', label: 'Цвет бренда', hint: 'Фирменный цвет QR и фона' },
  { id: 'logo', label: 'С логотипом', hint: 'Ваш знак в центре кода' },
  { id: 'poster', label: 'Поп-арт', hint: 'Смелые цветные композиции' },
];

const PALETTES = {
  classic: { bg: '#FFE9C9', wave1: '#5147C9', wave2: '#FF7F9E', wave3: '#FFC1C8', ink: '#171923' },
  dots: { bg: '#FFF0D8', wave1: '#FF5F8F', wave2: '#5147C9', wave3: '#171923', ink: '#171923' },
  brand: { bg: '#FFF0D8', wave1: '#5147C9', wave2: '#FF7F9E', wave3: '#FFD36B', ink: '#171923' },
  logo: { bg: '#5147C9', wave1: '#FF7F9E', wave2: '#FFE9C9', wave3: '#FFB3C4', ink: '#171923' },
  poster: { bg: '#FF7F9E', wave1: '#5147C9', wave2: '#FFE9C9', wave3: '#171923', ink: '#171923' },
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

function drawBackground(ctx, width, height, palette, template, brandColor) {
  const bg = template === 'brand' ? brandColor : palette.bg;
  roundedRect(ctx, 28, 28, width - 56, height - 56, 76, bg);

  // Крупные плавные цветовые ленты по краям — как в референсе.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(28, height * 0.43);
  ctx.bezierCurveTo(width * 0.22, height * 0.30, width * 0.32, height * 0.50, width * 0.48, height * 0.39);
  ctx.bezierCurveTo(width * 0.64, height * 0.28, width * 0.73, height * 0.12, width - 28, height * 0.22);
  ctx.lineTo(width - 28, 28);
  ctx.lineTo(28, 28);
  ctx.closePath();
  ctx.fillStyle = palette.wave1;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(28, height * 0.58);
  ctx.bezierCurveTo(width * 0.20, height * 0.42, width * 0.33, height * 0.50, width * 0.47, height * 0.59);
  ctx.bezierCurveTo(width * 0.67, height * 0.72, width * 0.78, height * 0.46, width - 28, height * 0.34);
  ctx.lineTo(width - 28, height - 28);
  ctx.lineTo(28, height - 28);
  ctx.closePath();
  ctx.fillStyle = palette.wave2;
  ctx.fill();

  if (template === 'dots' || template === 'poster' || template === 'brand') {
    ctx.beginPath();
    ctx.moveTo(28, height * 0.82);
    ctx.bezierCurveTo(width * 0.26, height * 0.72, width * 0.36, height * 0.90, width * 0.54, height * 0.81);
    ctx.bezierCurveTo(width * 0.73, height * 0.71, width * 0.82, height * 0.85, width - 28, height * 0.70);
    ctx.lineTo(width - 28, height - 28);
    ctx.lineTo(28, height - 28);
    ctx.closePath();
    ctx.fillStyle = palette.wave3;
    ctx.fill();
  }
  ctx.restore();
}

async function drawQr(canvas, { link, name, template, brandColor, logoUrl, slogan }) {
  const qr = QRCode.create(link, { errorCorrectionLevel: 'H' });
  const count = qr.modules.size;
  const width = 900;
  const height = 1040;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas_unavailable');

  const palette = template === 'brand' ? brandQrPalette(brandColor) : (PALETTES[template] || PALETTES.classic);
  drawBackground(ctx, width, height, palette, template, brandColor);

  // Белая карточка и отдельная белая тихая зона сохраняют высокий контраст QR.
  const cardX = 125;
  const cardY = 138;
  const cardW = 650;
  const cardH = 764;
  roundedRect(ctx, cardX, cardY, cardW, cardH, 58, '#ffffff');
  if (template === 'brand') {
    ctx.save();
    ctx.strokeStyle = palette.cardBorder;
    ctx.lineWidth = 12;
    roundedRect(ctx, cardX + 6, cardY + 6, cardW - 12, cardH - 12, 52, 'rgba(255,255,255,0)');
    ctx.stroke();
    ctx.restore();
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = palette.ink;
  ctx.font = '700 31px system-ui, sans-serif';
  ctx.fillText(name || 'Онлайн-запись', width / 2, cardY + 75, 570);

  const qrSide = 540;
  const moduleSize = qrSide / (count + 8);
  const qrX = (width - qrSide) / 2;
  const qrY = cardY + 112;
  roundedRect(ctx, qrX - 10, qrY - 10, qrSide + 20, qrSide + 20, 22, '#ffffff');
  // В шаблоне «Цвет бренда» фирменный цвет применяется и к модулям QR,
  // а не только к внешнему фону постера. brandAccentHex гарантирует контраст с белой карточкой.
  ctx.fillStyle = template === 'brand' ? brandColor : '#111827';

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
      const logoSize = 108;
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

  ctx.fillStyle = palette.ink;
  ctx.font = '700 34px system-ui, sans-serif';
  ctx.fillText((slogan || 'Запишитесь онлайн').trim().slice(0, 44), width / 2, cardY + cardH - 54, 570);
  return { logoLoaded };
}

/* QR генерируется локально, без сторонних сервисов. PNG экспортируется через canvas. */
export default function Share({ slug, name, ctx }) {
  const link = clientLink(slug);
  const canvasRef = useRef(null);
  const pngBlobRef = useRef(null);
  const pngDataUrlRef = useRef(null);
  const downloadUrlRef = useRef(null);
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
    pngBlobRef.current = null;
    pngDataUrlRef.current = null;
    downloadUrlRef.current = null;
    drawQr(canvasRef.current, { link, name, template, brandColor, logoUrl, slogan })
      .then(({ logoLoaded: loaded }) => new Promise((resolve, reject) => {
        const canvas = canvasRef.current;
        if (!canvas) return reject(new Error('canvas_unavailable'));
        try {
          canvas.toBlob((blob) => {
            if (!blob) return reject(new Error('png_export_failed'));
            resolve({ logoLoaded: loaded, blob, dataUrl: canvas.toDataURL('image/png') });
          }, 'image/png');
        } catch (error) {
          reject(error);
        }
      }))
      .then(({ logoLoaded: loaded, blob, dataUrl }) => {
        if (!active) return;
        pngBlobRef.current = blob;
        pngDataUrlRef.current = dataUrl;
        setLogoLoaded(loaded);
        // Upload in advance: Telegram's native downloadFile must be called synchronously
        // from the user's tap, so the signed HTTPS URL is prepared before that tap.
        const businessId = ctx && ctx.business && (ctx.business.id || ctx.business.business_id);
        const endpoint = edgeFunctionUrl('rapid-processor');
        if (businessId && endpoint && SUPABASE_ANON_KEY && window.Telegram?.WebApp?.initData) {
          const finishUploadPreparation = (fallbackMessage = '') => {
            if (!active) return;
            if (fallbackMessage) setMessage(fallbackMessage);
            setRenderState('ready');
          };
          const reader = new FileReader();
          reader.onload = async () => {
            try {
              const encoded = String(reader.result || '').split(',')[1] || '';
              if (!encoded) throw new Error('qr_file_read_empty');
              const response = await fetchWithTimeout(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', apikey: SUPABASE_ANON_KEY },
                body: JSON.stringify({
                  initData: window.Telegram.WebApp.initData,
                  action: 'qr_upload',
                  params: { business_id: businessId, data: encoded },
                }),
              });
              const result = await response.json();
              if (response.ok && result?.ok && typeof result.data?.url === 'string') {
                downloadUrlRef.current = result.data.url;
              } else {
                throw new Error('qr_upload_url_missing');
              }
            } catch (error) {
              console.warn('qr_download_prepare_failed');
              finishUploadPreparation('Не удалось подготовить загрузку через Telegram. Попробуйте «Поделиться» или отправить ссылку.');
              return;
            }
            finishUploadPreparation();
          };
          reader.onerror = () => {
            console.warn('qr_file_read_failed');
            finishUploadPreparation('Не удалось подготовить файл. Попробуйте «Поделиться» или отправить ссылку.');
          };
          reader.onabort = () => {
            finishUploadPreparation('Подготовка файла прервана. Попробуйте ещё раз.');
          };
          try {
            reader.readAsDataURL(blob);
          } catch (error) {
            console.warn('qr_file_read_start_failed');
            finishUploadPreparation('Не удалось подготовить файл. Попробуйте «Поделиться» или отправить ссылку.');
          }
        } else {
          setRenderState('ready');
        }
      })
      .catch(() => {
        if (active) setRenderState('error');
      });
    return () => { active = false; };
  }, [open, link, name, template, brandColor, logoUrl, slogan, ctx]);

  const copy = async () => {
    setCopied(await copyText(link));
    window.setTimeout(() => setCopied(false), 2000);
  };
  const share = () => openUrl(buildTelegramShareUrl(link, t('share.text', { name })));

  // Все тяжёлые операции экспорта выполняются заранее при построении preview.
  // В обработчике клика нет await: Android WebView теряет user activation после await,
  // из-за чего блокирует anchor download и navigator.share.
  const download = () => {
    const blob = pngBlobRef.current;
    const dataUrl = pngDataUrlRef.current;
    if (!blob || !dataUrl || renderState !== 'ready') {
      setMessage('QR-код ещё готовится. Попробуйте через секунду.');
      return;
    }
    const fileName = `${slug || 'slotly'}-qr.png`;
    const nativeDownload = WebApp && typeof WebApp.downloadFile === 'function'
      ? WebApp.downloadFile.bind(WebApp)
      : (window.Telegram?.WebApp && typeof window.Telegram.WebApp.downloadFile === 'function'
        ? window.Telegram.WebApp.downloadFile.bind(window.Telegram.WebApp)
        : null);
    if (nativeDownload && downloadUrlRef.current) {
      try {
        nativeDownload({ url: downloadUrlRef.current, file_name: fileName }, (accepted) => {
          setMessage(accepted ? 'Telegram начал загрузку PNG.' : 'Telegram отменил загрузку. Нажмите «Поделиться», чтобы сохранить файл.');
        });
        return;
      } catch (error) {
        setMessage('Не удалось передать файл Telegram. Попробуйте «Поделиться».');
        return;
      }
    }
    // Browser fallback outside Telegram or while the secure URL is being prepared.
    try {
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = fileName;
      anchor.rel = 'noopener';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 120000);
      setMessage('Файл подготовлен. Если Telegram не сохранил его, используйте «Поделиться».');
    } catch (error) {
      setMessage('Не удалось сохранить PNG. Нажмите «Поделиться».');
    }
  };

  const shareImage = () => {
    const blob = pngBlobRef.current;
    if (!blob || renderState !== 'ready') {
      setMessage('QR-код ещё готовится. Попробуйте через секунду.');
      return;
    }
    try {
      const file = new File([blob], `${slug || 'slotly'}-qr.png`, { type: 'image/png' });
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        // Важно: вызываем share синхронно внутри клика, до любого await.
        const sharing = navigator.share({ files: [file], title: `QR-код — ${name}` });
        sharing.then(() => setMessage('Изображение отправлено.')).catch((error) => {
          if (error && error.name === 'AbortError') return;
          setMessage('Не удалось открыть меню отправки файла. Используйте «Отправить ссылку в Telegram» или сохраните PNG.');
        });
      } else {
        // If Telegram's WebView cannot share a file, open Telegram's chat chooser
        // with the booking link instead of silently downloading the PNG.
        share();
        setMessage('Открылось меню Telegram: выберите чат и отправьте ссылку на запись. PNG можно сохранить отдельно.');
      }
    } catch (error) {
      share();
      setMessage('Открылось меню Telegram: выберите чат и отправьте ссылку на запись. PNG можно сохранить отдельно.');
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
                placeholder="Например: Выберите удобное время"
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
              <Btn className="w-full" onClick={download} disabled={renderState !== 'ready'}>Сохранить PNG</Btn>
              <Btn variant="secondary" className="w-full" onClick={shareImage} disabled={renderState !== 'ready'}>Поделиться</Btn>
            </div>
            <Btn variant="secondary" className="w-full" onClick={share}>Отправить ссылку в Telegram</Btn>
          </section>
        </div>
      )}
    </div>
  );
}
