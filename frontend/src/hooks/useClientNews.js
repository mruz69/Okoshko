import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';

export function useClientNews({ phase, tab, business }) {
  const [news, setNews] = useState({ items: null, loading: false, error: false });

  useEffect(() => {
    if (phase !== 'ready' || tab !== 'news' || !business) return undefined;
    let active = true;
    setNews((current) => ({ ...current, loading: true, error: false }));
    api('public_posts', { slug: business.slug }).then((response) => {
      if (!active) return;
      setNews((current) => (
        response.ok
          ? { items: (response.data && response.data.items) || [], loading: false, error: false }
          : { items: current.items, loading: false, error: true }
      ));
    });
    return () => {
      active = false;
    };
  }, [phase, tab, business?.slug]);

  return news;
}
