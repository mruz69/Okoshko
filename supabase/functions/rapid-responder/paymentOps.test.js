import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRefundCommand } from './paymentOps.js';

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
