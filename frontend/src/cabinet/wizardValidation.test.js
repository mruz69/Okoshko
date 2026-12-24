import test from 'node:test';
import assert from 'node:assert/strict';
import { validateWeek } from './wizardValidation.js';

const day = { on: true, start: '10:00', end: '19:00', br: true, bs: '13:00', be: '14:00' };

test('requires at least one active workday', () => {
  assert.equal(validateWeek({ 1: { ...day, on: false }, 2: { ...day, on: false } }), 'no_work_days');
  assert.equal(validateWeek({}), 'no_work_days');
  assert.equal(validateWeek({ 8: day }), 'no_work_days');
});

test('accepts a valid workday and an optional disabled break', () => {
  assert.equal(validateWeek({ 1: day }), null);
  assert.equal(validateWeek({ 1: { ...day, br: false } }), null);
});

test('rejects an empty or reversed working interval', () => {
  assert.equal(validateWeek({ 1: { ...day, start: '', end: '19:00' } }), 'invalid_time');
  assert.equal(validateWeek({ 1: { ...day, start: '19:00', end: '10:00' } }), 'invalid_time');
});

test('rejects an empty or reversed break interval', () => {
  assert.equal(validateWeek({ 1: { ...day, bs: '14:00', be: '13:00' } }), 'invalid_time');
  assert.equal(validateWeek({ 1: { ...day, bs: '', be: '14:00' } }), 'invalid_time');
});
