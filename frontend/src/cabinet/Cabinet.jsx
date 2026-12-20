import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import WebApp from '@twa-dev/sdk';
import { t, errorText, ownerApi, todayIn, clientLink, openUrl } from './lib';
import { Spinner, Notice, Btn, Badge } from './ui';
import { tm } from './moreText';
import { planLife, tpl } from './planLifeText';
import { setTerms } from '../i18n/index.js';
import Wizard from './Wizard';
import { twz } from './wizardText';
import Bookings from './Bookings';
import Schedule from './Schedule';
import Services from './Services';
import Clients from './Clients';
import Share from './Share';
import Settings from './Settings';
import Plan from './Plan';
import Integrations from './Integrations';
import Templates from './Templates';
import ReviewsManage from './ReviewsManage';
import { trc } from './reviewsText';
import NewsManage from './NewsManage';
import Report from './Report';
import { trp } from './reportText';
import { tnw } from './newsText';
import Design from './Design';
import ProfileEdit from './ProfileEdit';
import { tdoc, openDoc } from './docLink';
import { restoreCabinetScheme, syncCabinetTheme } from './themeSync';
import { useTelegramBackButton } from './backNav';
import Icon from '../components/Icon.jsx';

/* Цвет кабинета из памяти устройства: ставим до первого показа экранов */
restoreCabinetScheme();

const TABS = ['bookings', 'schedule', 'services', 'clients', 'more'];
const TABS_PRO = ['bookings', 'schedule', 'services', 'clients', 'report', 'more'];
const hasReport = (b) => ['pro', 'business'].indexOf(String((b && b.plan) || 'free').toLowerCase()) !== -1;
const ICONS = { bookings: 'clipboard', schedule: 'calendar', services: 'scissors', clients: 'users', report: 'chart', more: 'more' };

function MenuRow({ title, hint, onClick }) {
  return (
    <button type="button" onClick={onClick} className="slotly-owner-menu-row flex w-full items-center justify-between rounded-xl bg-slate-50 p-3 text-left active:bg-slate-100">
      <span>
        <span className="block text-sm font-medium text-slate-900">{title}</span>
        <span className="block text-xs text-slate-500">{hint}</span>
      </span>
      <span className="text-xl text-slate-400">›</span>
    </button>
  );
}

function More({ ctx, businesses, onSwitch, onAdd }) {
  const b = ctx.business;
  const [planSummary, setPlanSummary] = useState(null);
  useEffect(() => {
    let active = true;
    ctx.call('plan_info').then((data) => {
      if (!active) return;
      setPlanSummary({ plan: data.plan, life: planLife(data.plan, data.plan_expires_at) });
    }).catch(() => {});
    return () => { active = false; };
  }, [ctx.business.id]);
  const [views, setViews] = useState([]);
  const view = views.length ? views[views.length - 1] : null;
  const navigate = (next) => setViews((stack) => [...stack, next]);
  const back = useCallback(() => setViews((stack) => stack.slice(0, -1)), []);

  useTelegramBackButton(!!view, back);

  const backButton = (
    <button
      type="button"
      onClick={back}
      className="inline-flex min-h-11 items-center gap-2 rounded-full border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm active:bg-slate-50"
      aria-label="Назад"
    >
      <Icon name="chevron" size={17} className="rotate-180" />
      {tm('more2.back')}
    </button>
  );

  if (view) {
    return (
      <div className="slotly-owner space-y-4">
        {backButton}
        {view === 'settings' && (
          <>
            <h1 className="slotly-owner-heading">{tm('more2.settings')}</h1>
            <div className="space-y-2">
              <MenuRow title={tm('settings.main')} hint={tm('settings.mainHint')} onClick={() => navigate('settings-main')} />
              <MenuRow title={tm('settings.contacts')} hint={tm('settings.contactsHint')} onClick={() => navigate('settings-contacts')} />
              <MenuRow title={tm('more2.plan')} hint={tm('more2.planHint')} onClick={() => navigate('settings-plan')} />
              <MenuRow title={tm('more2.templates')} hint={tm('more2.templatesHint')} onClick={() => navigate('settings-templates')} />
              <MenuRow title={tm('more2.integrations')} hint={tm('more2.integrationsHint')} onClick={() => navigate('settings-integrations')} />
              <MenuRow title={tdoc('doc.title')} hint={tdoc('doc.hint')} onClick={openDoc} />
            </div>
          </>
        )}
        {view === 'settings-main' && <Settings ctx={ctx} />}
        {view === 'settings-contacts' && <ProfileEdit ctx={ctx} />}
        {view === 'settings-plan' && <Plan ctx={ctx} />}
        {view === 'settings-templates' && <Templates ctx={ctx} />}
        {view === 'settings-integrations' && <Integrations />}
        {view === 'design' && <Design ctx={ctx} />}
        {view === 'reviews' && <ReviewsManage ctx={ctx} />}
        {view === 'news' && <NewsManage ctx={ctx} />}
      </div>
    );
  }

  return (
    <div className="slotly-owner space-y-4">
      <div className="slotly-owner-business-head space-y-1">
        <div className="slotly-owner-eyebrow">ПАНЕЛЬ УПРАВЛЕНИЯ</div>
        <h1 className="slotly-owner-heading">{b.name}</h1>
        <div className="text-xs text-slate-500">{b.timezone} · {b.currency}</div>
        <div className="text-xs text-slate-500">{tm('more.plan')}: <Badge tone="blue">{String(planSummary && planSummary.life && planSummary.life.expired ? 'free' : planSummary && planSummary.plan || b.plan || 'free').toUpperCase()}</Badge></div>
        {planSummary && planSummary.life && !planSummary.life.expired && <div className="text-xs text-slate-500">{tpl('active', planSummary.life)}</div>}
        {planSummary && planSummary.life && planSummary.life.expired && <div className="text-xs text-amber-700">{tpl('expired')}</div>}
      </div>

      <div className="space-y-2">
        <h2 className="text-sm font-semibold text-slate-500">{t('more.link')}</h2>
        <Share slug={b.slug} name={b.name} ctx={ctx} />
        <Btn variant="secondary" className="w-full" onClick={() => openUrl(clientLink(b.slug))}>
          {t('more.openAsClient')}
        </Btn>
      </div>

      <div className="space-y-2">
        <MenuRow title={tm('more2.design')} hint={tm('more2.designHint')} onClick={() => navigate('design')} />
        <MenuRow title={trc('menu.title')} hint={trc('menu.hint')} onClick={() => navigate('reviews')} />
        <MenuRow title={tnw('menu.title')} hint={tnw('menu.hint')} onClick={() => navigate('news')} />
        <MenuRow title={tm('more2.settings')} hint={tm('more2.settingsHint')} onClick={() => navigate('settings')} />
      </div>

      <MenuRow title={twz('add.title')} hint={twz('add.hint')} onClick={onAdd} />
      {businesses.length > 1 && (
        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-slate-500">{t('more.switch')}</h2>
          {businesses.map((x) => (
            <Btn key={x.id} variant={x.id === b.id ? 'primary' : 'secondary'} className="w-full" onClick={() => onSwitch(x.id)}>
              {x.name}
            </Btn>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Cabinet() {
  const [state, setState] = useState({ loading: true, error: null, data: null });
  const [tab, setTab] = useState('bookings');
  const [resume, setResume] = useState(null);
  const [adding, setAdding] = useState(null);
  const loadRequestId = useRef(0);
  const insideTelegram = !!WebApp.initData;

  const load = useCallback(async (silent, id) => {
    const requestId = ++loadRequestId.current;
    if (!silent) setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await ownerApi('bootstrap', id ? { business_id: id } : {});
      if (requestId !== loadRequestId.current) return;
      if (data && data.business) {
        setTerms(data.business.terminology);
        if (!silent) {
          syncCabinetTheme(data.business.id);
          ownerApi('visit_ping', { business_id: data.business.id }).catch(() => {});
        }
      }
      let rs = null;
      if (data && data.business && !silent) {
        const ids = (data.businesses || []).map((x) => x.id);
        if (ids.indexOf(data.business.id) === -1) ids.unshift(data.business.id);
        const sts = await Promise.all(ids.map((bid) => ownerApi('onboarding_state', { business_id: bid }).catch(() => null)));
        if (requestId !== loadRequestId.current) return;
        rs = sts.find((st) => st && st.needs_setup) || null;
      }
      if (requestId !== loadRequestId.current) return;
      setResume(rs);
      setState({ loading: false, error: null, data });
    } catch (e) {
      if (requestId !== loadRequestId.current) return;
      setState((s) => ({ ...s, loading: false, error: errorText(e) }));
    }
  }, []);

  useEffect(() => {
    try {
      WebApp.ready();
      WebApp.expand();
    } catch (e) {
      /* вне Telegram */
    }
    if (insideTelegram) load(false);
  }, [load, insideTelegram]);

  const data = state.data;
  const business = data && data.business;
  const ctx = useMemo(() => {
    if (!business) return null;
    return {
      business,
      services: data.services,
      reload: () => load(true, business.id),
      call: (action, params) => ownerApi(action, { business_id: business.id, ...params }),
    };
  }, [data]); // eslint-disable-line react-hooks/exhaustive-deps

  const startAdd = async () => {
    try {
      const r = await ownerApi('presets_list', {});
      setAdding((r && r.items) || []);
    } catch (e) {
      try {
        WebApp.showAlert(errorText(e));
      } catch (e2) {
        /* вне Telegram */
      }
    }
  };

  if (!insideTelegram) {
    return (
      <div className="p-4">
        <Notice kind="warn">{t('cab.outside')}</Notice>
      </div>
    );
  }
  if (state.loading && !data) return <Spinner />;
  if (state.error && !data) {
    return (
      <div className="space-y-3 p-4">
        <Notice kind="error">{state.error}</Notice>
        <Btn className="w-full" onClick={() => load(false)}>
          {t('common.retry')}
        </Btn>
      </div>
    );
  }
  if (!business) {
    return (
      <div className="mx-auto max-w-md p-4">
        <Wizard presets={data.presets} onDone={(id) => load(false, id)} />
      </div>
    );
  }
  if (resume) {
    return (
      <div className="mx-auto max-w-md p-4">
        <Wizard presets={data.presets} resume={resume} onDone={(id) => load(false, id)} />
      </div>
    );
  }

  if (adding) {
    return (
      <div className="mx-auto max-w-md p-4">
        <Wizard
          presets={adding}
          onCancel={() => setAdding(null)}
          onDone={(id) => {
            setAdding(null);
            load(false, id);
          }}
        />
      </div>
    );
  }

  const today = todayIn(business.timezone);
  const tabs = hasReport(business) ? TABS_PRO : TABS;
  const curTab = tabs.indexOf(tab) !== -1 ? tab : 'bookings';
  return (
    <div className="slotly-owner mx-auto min-h-screen max-w-md pb-24">
      <div className="slotly-owner-content p-4 pb-36">
        {curTab === 'bookings' && <Bookings ctx={ctx} today={today} />}
        {curTab === 'schedule' && <Schedule ctx={ctx} today={today} />}
        {curTab === 'services' && <Services ctx={ctx} />}
        {curTab === 'clients' && <Clients ctx={ctx} />}
        {curTab === 'report' && <Report ctx={ctx} today={today} />}
        {curTab === 'more' && <More ctx={ctx} businesses={data.businesses} onSwitch={(id) => load(false, id)} onAdd={startAdd} />}
      </div>
      <nav aria-label="Основная навигация кабинета" className="slotly-owner-nav fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 shadow-[0_-4px_18px_rgba(15,23,42,0.04)] backdrop-blur-md" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
        <div className="mx-auto flex max-w-md">
          {tabs.map((k) => (
            <button key={k} type="button" onClick={() => setTab(k)} aria-current={curTab === k ? 'page' : undefined} aria-label={k === 'report' ? trp('tab') : t('tab.' + k)} className={`slotly-owner-tab flex-1 min-w-0 min-h-[56px] px-0.5 py-2 text-center text-[11px] leading-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-inset ${curTab === k ? 'is-active font-semibold text-blue-600' : 'text-slate-500'}`}>
              <div className="mb-1 flex justify-center"><Icon name={ICONS[k]} size={21} strokeWidth={curTab === k ? 2.1 : 1.7} /></div>
              {k === 'report' ? trp('tab') : t('tab.' + k)}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
// конец файла Cabinet.jsx
