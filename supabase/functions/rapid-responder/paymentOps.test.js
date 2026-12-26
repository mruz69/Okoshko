import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRefundCommand, telegramRefundAlreadyCompleted } from './paymentOps.js';

test('parses a valid refund command', () => {
  assert.deepEqual(parseRefundCommand('/refund 123456789 charge-id_123'), {
    userId: 123456789,
    chargeId: 'charge-id_123',
  });
});

test('accepts a bot-qualified command name', () => {
  assert.deepEqual(parseRefundCommand('/refund@slotlyby_bot 123 charge'), { userId: 123, chargeId: 'charge' });
});

test('rejects missing, extra, malformed, or unsafe arguments', () => {
  for (const value of ['/refund', '/refund 123', '/refund 0 charge', '/refund -1 charge', '/refund 1 charge extra', '/refund 9007199254740992 charge', '/refund 1 ']) {
    assert.equal(parseRefundCommand(value), null, value);
  }
});

test('recognizes Telegram response for a charge that was already refunded', () => {
  assert.equal(telegramRefundAlreadyCompleted({ ok: false, description: 'CHARGE_ALREADY_REFUNDED' }), true);
  assert.equal(telegramRefundAlreadyCompleted({ ok: false, description: 'Charge already refunded' }), true);
});

test('does not treat unrelated Telegram refund errors as completed refunds', () => {
  assert.equal(telegramRefundAlreadyCompleted({ ok: false, description: 'Bad Request: payment not found' }), false);
  assert.equal(telegramRefundAlreadyCompleted(null), false);
  assert.equal(telegramRefundAlreadyCompleted({ ok: true }), false);
});

import { refundEntitlementSummary } from './paymentOps.js';

test('describes a newly synchronized refund entitlement', () => {
  assert.equal(refundEntitlementSummary({ entitlement_changed: true, plan: 'free' }), 'Тариф бизнеса переключён на Free.');
  assert.equal(refundEntitlementSummary({ entitlement_changed: true, plan: 'pro' }), 'Доступ сохранён по другой действующей подписке (pro).');
});

test('describes an idempotent retry without claiming access was unchanged', () => {
  assert.equal(refundEntitlementSummary({ already: true, plan: 'free' }), 'Тариф уже Free; синхронизация ранее выполнена.');
  assert.equal(refundEntitlementSummary({ already: true, plan: 'pro' }), 'Текущий доступ сохранён по действующему тарифу (pro).');
});

test('explains when a refunded older payment does not determine the current entitlement', () => {
  assert.equal(refundEntitlementSummary({ already: false, entitlement_changed: false, plan: 'pro' }), 'Возвращённый платёж уже не определял текущий тариф; действующий доступ не изменён.');
});
