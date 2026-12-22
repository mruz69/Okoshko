import { useCallback, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { addDays, dateKey } from '../lib/format.js';

const EMPTY_STATE = { loading: false, error: null, slots: [] };

export function useClientSlotAvailability(business) {
  const [slotsState, setSlotsState] = useState(EMPTY_STATE);
  const [reschSlots, setReschSlots] = useState(EMPTY_STATE);
  const slotsRequest = useRef(0);
  const rescheduleRequest = useRef(0);

  const loadSlots = useCallback(async (serviceIds) => {
    if (!business) return;
    const requestId = ++slotsRequest.current;
    setSlotsState({ loading: true, error: null, slots: [] });

    const today = dateKey(new Date(), business.timezone);
    const rules = business.booking_rules || {};
    const horizon = Number(rules.horizon_days || 30);
    const response = await api('available_slots', {
      business_id: business.id,
      service_ids: serviceIds,
      from: today,
      to: addDays(today, horizon),
    });

    if (requestId !== slotsRequest.current) return;
    setSlotsState(
      response.ok
        ? { loading: false, error: null, slots: response.data.slots }
        : { loading: false, error: response.error || 'generic', slots: [] }
    );
  }, [business]);

  const loadReschSlots = useCallback(async (booking) => {
    if (!booking) return;
    const requestId = ++rescheduleRequest.current;
    setReschSlots({ loading: true, error: null, slots: [] });

    const today = dateKey(new Date(), booking.timezone);
    const response = await api('available_slots', {
      business_id: booking.business_id,
      service_ids: booking.service_ids,
      from: today,
      to: addDays(today, 60),
      staff_id: booking.staff_id,
    });

    if (requestId !== rescheduleRequest.current) return;
    setReschSlots(
      response.ok
        ? { loading: false, error: null, slots: response.data.slots }
        : { loading: false, error: response.error || 'generic', slots: [] }
    );
  }, []);

  return { slotsState, reschSlots, loadSlots, loadReschSlots };
}
