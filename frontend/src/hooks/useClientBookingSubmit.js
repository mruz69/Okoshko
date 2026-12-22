import { useCallback, useState } from 'react';
import { api } from '../lib/api.js';

export function useClientBookingSubmit({
  business,
  selected,
  slot,
  setSelected,
  setSlot,
  setView,
  setResult,
  setNotice,
  loadSlots,
  askWriteAccess,
  haptic,
}) {
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const clearSubmitError = useCallback(() => setSubmitError(null), []);

  const submit = useCallback(async (form) => {
    if (!business || !slot) {
      setSubmitError('generic');
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    const canMessage = await askWriteAccess();
    const response = await api('create_booking', {
      business_id: business.id,
      staff_id: slot.staffId,
      service_ids: selected,
      starts_at: slot.start,
      client_name: form.name,
      client_phone: form.phone || null,
      notes: form.notes || null,
      consent: true,
      can_message: canMessage,
    });
    setSubmitting(false);

    if (response.ok) {
      haptic('success');
      setResult({
        services: (business.services || []).filter((service) => selected.includes(service.id)),
        slot,
        canMessage,
      });
      setSelected([]);
      setSlot(null);
      setView('done');
      return;
    }

    if (response.error === 'slot_unavailable' || response.error === 'slot_taken') {
      setNotice(true);
      setSlot(null);
      setView('slots');
      loadSlots(selected);
      return;
    }

    setSubmitError(response.error || 'generic');
  }, [
    business,
    selected,
    slot,
    setSelected,
    setSlot,
    setView,
    setResult,
    setNotice,
    loadSlots,
    askWriteAccess,
    haptic,
  ]);

  return { submitting, submitError, submit, clearSubmitError };
}
