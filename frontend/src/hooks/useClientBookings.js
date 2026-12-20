import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api.js';

export function useClientBookings({ phase, tab, boot }) {
  const [bookings, setBookings] = useState({ loading: false, error: null, bookings: [] });

  const loadBookings = useCallback(async () => {
    setBookings((current) => ({ ...current, loading: true, error: null }));
    const response = await api('my_bookings');
    setBookings(
      response.ok
        ? { loading: false, error: null, bookings: response.data.bookings }
        : { loading: false, error: response.error || 'generic', bookings: [] }
    );
  }, []);

  useEffect(() => {
    if (phase === 'ready' && (tab === 'bookings' || (tab === 'home' && boot && boot.business))) {
      loadBookings();
    }
  }, [phase, tab, boot, loadBookings]);

  return { bookings, loadBookings };
}
