import { useEffect } from 'react';
import WebApp from '@twa-dev/sdk';
import { setTerms } from '../i18n/index.js';
import { applyBrand, cacheBrand, getCachedBrand } from '../lib/brand.js';
import { api } from '../lib/api.js';

export function useClientBootstrap({
  insideTelegram,
  slug,
  reviewId,
  setBoot,
  setBootError,
  setExtra,
  setPhase,
  setReviewStart,
  setTab,
}) {
  useEffect(() => {
    if (!insideTelegram) return undefined;
    let active = true;
    WebApp.ready();
    WebApp.expand();
    const cachedBrand = getCachedBrand(slug);
    if (cachedBrand) applyBrand(cachedBrand);

    (async () => {
      let useSlug = slug;
      let startReview = null;
      if (reviewId) {
        const reviewContext = await api('review_context', { booking_id: reviewId });
        if (!active) return;
        if (reviewContext.ok && reviewContext.data && reviewContext.data.slug) {
          useSlug = reviewContext.data.slug;
          startReview = reviewId;
        }
      }

      const response = await api('bootstrap', useSlug ? { slug: useSlug } : {});
      if (!active) return;
      if (response.ok) {
        if (response.data && response.data.business) {
          setTerms(response.data.business.terminology);
          applyBrand(response.data.business.theme);
          cacheBrand(response.data.business.slug, response.data.business.theme);
          api('public_extra', { slug: response.data.business.slug }).then((extraResponse) => {
            if (active && extraResponse.ok) setExtra(extraResponse.data);
          });
          if (startReview) {
            setReviewStart(startReview);
            setTab('reviews');
          }
        }
        setBoot(response.data);
        setPhase('ready');
      } else {
        setBootError(response.error || 'generic');
        setPhase('error');
      }
    })();

    return () => {
      active = false;
    };
  }, [insideTelegram, slug, reviewId, setBoot, setBootError, setExtra, setPhase, setReviewStart, setTab]);
}
