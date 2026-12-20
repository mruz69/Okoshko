import test from 'node:test';
import assert from 'node:assert/strict';
import { parseStartParam } from './startParams.js';

test('parseStartParam accepts a valid business slug', () => {
  assert.deepEqual(parseStartParam('Studio-123'), {
    slug: 'studio-123',
    reviewId: null,
  });
});

test('parseStartParam recognizes a review deep link', () => {
  const id = 'a1b2c3d4-e5f6-4789-8123-abcdefabcdef';
  assert.deepEqual(parseStartParam('r_' + id), {
    slug: null,
    reviewId: id,
  });
});

test('parseStartParam rejects malformed launch values', () => {
  assert.deepEqual(parseStartParam('../admin'), { slug: null, reviewId: null });
  assert.deepEqual(parseStartParam('ab'), { slug: null, reviewId: null });
  assert.deepEqual(parseStartParam(''), { slug: null, reviewId: null });
});
