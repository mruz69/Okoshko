export function canShowCancelAction(booking) {
  // Old server payloads remain backward-compatible until the additive SQL migration is applied.
  return booking?.can_cancel !== false;
}
