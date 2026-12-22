import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';

export function useClientBookings({ phase, tab, boot }) {
  const [bookings, setBookings] = useState({ loading: false, error: null, bookings: [] });
  const requestIdRef = useRef(0);

  const loadBookings = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setBookings((current) => ({ ...current, loading: true, error: null }));
    const response = await api('my_bookings');
    if (requestId !== requestIdRef.current) return;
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
    return () => {
      requestIdRef.current += 1;
    };
  }, [phase, tab, boot, loadBookings]);

  return { bookings, loadBookings };
}
