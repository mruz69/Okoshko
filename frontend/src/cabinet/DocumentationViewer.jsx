import { DOC_PATH, DOC_URL } from './docLink.js';
import { openUrl } from './lib';
import { Btn } from './ui';

export default function DocumentationViewer() {
  return (
    <section className="space-y-3">
      <div>
        <h1 className="slotly-owner-heading">Документация</h1>
        <p className="mt-1 text-xs text-slate-500">Инструкция по работе в Slotly (PDF)</p>
      </div>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white" style={{ height: 'min(68vh, 720px)' }}>
        <iframe
          src={DOC_PATH + '#view=FitH'}
          title="Документация Slotly"
          className="h-full w-full"
        />
      </div>
      <p className="text-xs leading-relaxed text-slate-500">
        Если встроенный просмотр не поддерживается Telegram на вашем устройстве, откройте PDF отдельно или скачайте его.
      </p>
      <div className="grid grid-cols-2 gap-2">
        <Btn variant="secondary" className="w-full" onClick={() => openUrl(DOC_URL)}>Открыть отдельно</Btn>
        <a
          href={DOC_PATH}
          download="Slotly-Documentation.pdf"
          className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-3 text-center text-sm font-semibold text-slate-700 active:bg-slate-50"
        >
          Скачать PDF
        </a>
      </div>
    </section>
  );
}
