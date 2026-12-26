import test from 'node:test';
import assert from 'node:assert/strict';
import { canShowCancelAction } from './bookingActions.js';

test('hide cancel action when server policy explicitly denies cancellation', () => {
  assert.equal(canShowCancelAction({ can_cancel: false }), false);
});

test('keep cancel action for allowed and legacy payloads', () => {
  assert.equal(canShowCancelAction({ can_cancel: true }), true);
  assert.equal(canShowCancelAction({}), true);
  assert.equal(canShowCancelAction(null), true);
});
