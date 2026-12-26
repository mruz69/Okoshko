import test from 'node:test';
import assert from 'node:assert/strict';
import { isBusinessLimitReached, MAX_BUSINESSES } from './businessLimit.js';

test('allows adding a business below the configured limit', () => {
  assert.equal(isBusinessLimitReached([]), false);
  assert.equal(isBusinessLimitReached([{ id: 1 }, { id: 2 }]), false);
});

test('blocks opening the add flow at or above the configured limit', () => {
  assert.equal(MAX_BUSINESSES, 3);
  assert.equal(isBusinessLimitReached([{ id: 1 }, { id: 2 }, { id: 3 }]), true);
  assert.equal(isBusinessLimitReached([{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }]), true);
});

test('does not block when the business list is unavailable', () => {
  assert.equal(isBusinessLimitReached(null), false);
  assert.equal(isBusinessLimitReached(undefined), false);
});

test('supports an explicit limit for isolated checks', () => {
  assert.equal(isBusinessLimitReached([{ id: 1 }], 1), true);
  assert.equal(isBusinessLimitReached([{ id: 1 }], 2), false);
});
