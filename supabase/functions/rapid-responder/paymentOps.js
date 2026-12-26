export function parseRefundCommand(text) {
  const parts = String(text || '').trim().split(/\\s+/);
  const command = parts.shift() || '';
  if (!/^\\/refund(?:@\\w+)?$/i.test(command) || parts.length !== 2) return null;

  const userIdText = parts[0];
  if (!/^[1-9]\\d*$/.test(userIdText)) return null;
  const userId = Number(userIdText);
  if (!Number.isSafeInteger(userId)) return null;

  const chargeId = parts[1];
  if (!chargeId || chargeId.length > 256 || /\\s/.test(chargeId)) return null;
  return { userId, chargeId };
}

export function telegramRefundAlreadyCompleted(response) {
  const description = String(response?.description || '').toUpperCase();
  return response?.ok !== true && (
    description.includes('CHARGE_ALREADY_REFUNDED') ||
    description.includes('ALREADY REFUNDED')
  );
}
