import { useCallback, useState } from 'react';
import { api } from '../lib/api.js';
import { fullDateLabel } from '../lib/format.js';
import { tr, rescheduleError } from '../i18n/reschedule.js';

export function useClientReschedule({ loadBookings, loadReschSlots, confirmDialog, alertText, haptic }) {
  const [resch, setResch] = useState(null);
  const [reschNotice, setReschNotice] = useState(false);
  const [reschBusy, setReschBusy] = useState(false);

  const clearReschedule = useCallback(() => setResch(null), []);

  const startReschedule = useCallback((booking) => {
    setReschNotice(false);
    setResch(booking);
    loadReschSlots(booking);
  }, [loadReschSlots]);

  const pickReschedule = useCallback(async (slot) => {
    if (!resch || reschBusy) return;
    const confirmed = await confirmDialog(
      tr('ask').replace('{date}', fullDateLabel(slot.start, resch.timezone))
    );
    if (!confirmed) return;

    setReschBusy(true);
    const response = await api('reschedule_booking', {
      booking_id: resch.id,
      starts_at: slot.start,
    });
    setReschBusy(false);

    if (response.ok) {
      haptic('success');
      clearReschedule();
      loadBookings();
      alertText(tr('done'));
      return;
    }

    if (response.error === 'slot_unavailable' || response.error === 'slot_taken') {
      setReschNotice(true);
      loadReschSlots(resch);
      return;
    }

    alertText(rescheduleError(response.error));
    if (
      response.error === 'too_late_to_reschedule' ||
      response.error === 'booking_not_active' ||
      response.error === 'reschedule_unavailable'
    ) {
      clearReschedule();
      loadBookings();
    }
  }, [resch, reschBusy, confirmDialog, haptic, clearReschedule, loadBookings, alertText, loadReschSlots]);

  return { resch, reschNotice, reschBusy, startReschedule, pickReschedule, clearReschedule };
}
