import test from 'node:test';
import assert from 'node:assert/strict';
import {
  plural,
  dateKey,
  addDays,
  groupSlotsByDay,
  cartTotals,
  parseSlug,
} from './format.js';

test('plural selects Russian plural forms, including teens and negatives', () => {
  const forms = ['запись', 'записи', 'записей'];
  assert.equal(plural(1, forms), 'запись');
  assert.equal(plural(2, forms), 'записи');
  assert.equal(plural(5, forms), 'записей');
  assert.equal(plural(11, forms), 'записей');
  assert.equal(plural(21, forms), 'запись');
  assert.equal(plural(-2, forms), 'записи');
});

test('dateKey uses the requested timezone rather than UTC', () => {
  const instant = '2026-01-01T23:30:00.000Z';
  assert.equal(dateKey(instant, 'America/New_York'), '2026-01-01');
  assert.equal(dateKey(instant, 'Europe/Paris'), '2026-01-02');
});

test('addDays handles month boundaries and leap years', () => {
  assert.equal(addDays('2024-02-28', 1), '2024-02-29');
  assert.equal(addDays('2024-02-29', 1), '2024-03-01');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
});

test('groupSlotsByDay sorts slots and removes duplicate instants', () => {
  const slots = [
    { start: '2026-05-04T10:00:00.000Z', staff_id: 'b' },
    { start: '2026-05-04T09:00:00.000Z', staff_id: 'a' },
    { start: '2026-05-04T09:00:00.000Z', staff_id: 'b' },
  ];
  const grouped = groupSlotsByDay(slots, 'UTC');
  assert.equal(grouped.length, 1);
  assert.equal(grouped[0].key, '2026-05-04');
  assert.deepEqual(grouped[0].times.map((slot) => slot.label), ['09:00', '10:00']);
  assert.equal(grouped[0].times[0].staffId, 'a');
});

test('cartTotals only counts selected services', () => {
  const services = [
    { id: 'a', duration_minutes: 30, price: 20 },
    { id: 'b', duration_minutes: 45, price: 35 },
  ];
  assert.deepEqual(cartTotals(services, ['b']), {
    chosen: [services[1]],
    count: 1,
    minutes: 45,
    price: 35,
  });
});

test('parseSlug accepts safe slugs and rejects malformed values', () => {
  assert.equal(parseSlug('studio-123'), 'studio-123');
  assert.equal(parseSlug('../admin'), null);
  assert.equal(parseSlug('ab'), null);
  assert.equal(parseSlug(''), null);
});
