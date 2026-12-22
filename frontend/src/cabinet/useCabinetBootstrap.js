import { useCallback, useEffect, useRef, useState } from 'react';
import WebApp from '@twa-dev/sdk';
import { errorText, ownerApi } from './lib';
import { setTerms } from '../i18n/index.js';
import { syncCabinetTheme } from './themeSync';

export function useCabinetBootstrap() {
  const [state, setState] = useState({ loading: true, error: null, data: null });
  const [resume, setResume] = useState(null);
  const requestIdRef = useRef(0);
  const insideTelegram = Boolean(WebApp.initData);

  const load = useCallback(async (silent, businessId) => {
    const requestId = ++requestIdRef.current;
    if (!silent) setState((current) => ({ ...current, loading: true, error: null }));

    try {
      const data = await ownerApi('bootstrap', businessId ? { business_id: businessId } : {});
      if (requestId !== requestIdRef.current) return;

      if (data?.business) {
        setTerms(data.business.terminology);
        if (!silent) {
          syncCabinetTheme(data.business.id);
          ownerApi('visit_ping', { business_id: data.business.id }).catch(() => {});
        }
      }

      let nextResume = null;
      if (data?.business && !silent) {
        const businessIds = (data.businesses || []).map((business) => business.id);
        if (!businessIds.includes(data.business.id)) businessIds.unshift(data.business.id);
        const onboardingStates = await Promise.all(
          businessIds.map((id) => ownerApi('onboarding_state', { business_id: id }).catch(() => null))
        );
        if (requestId !== requestIdRef.current) return;
        nextResume = onboardingStates.find((item) => item?.needs_setup) || null;
      }

      if (requestId !== requestIdRef.current) return;
      setResume(nextResume);
      setState({ loading: false, error: null, data });
    } catch (error) {
      if (requestId !== requestIdRef.current) return;
      setState((current) => ({ ...current, loading: false, error: errorText(error) }));
    }
  }, []);

  useEffect(() => {
    try {
      WebApp.ready();
      WebApp.expand();
    } catch (error) {
      /* вне Telegram */
    }
    if (insideTelegram) load(false);
  }, [load, insideTelegram]);

  return { state, resume, load, insideTelegram };
}
