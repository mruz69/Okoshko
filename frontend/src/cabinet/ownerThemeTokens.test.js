import test from 'node:test';
import assert from 'node:assert/strict';
import { buildOwnerThemeTokens } from './ownerThemeTokens.js';

 test('maps each preset accent to owner buttons and chart colors', () => {
  const blue = buildOwnerThemeTokens({ scheme: 'blue' });
  const green = buildOwnerThemeTokens({ scheme: 'green' });
  assert.equal(blue['--slotly-owner-accent-light'], '#2563eb');
  assert.equal(green['--slotly-owner-accent-light'], '#15803d');
  assert.notEqual(blue['--slotly-owner-accent-light'], green['--slotly-owner-accent-light']);
  assert.notEqual(blue['--slotly-owner-chart-completed-light'], green['--slotly-owner-chart-completed-light']);
});

test('creates separate, non-empty chart colors for light and dark themes', () => {
  const tokens = buildOwnerThemeTokens({ scheme: 'violet' });
  for (const key of [
    '--slotly-owner-chart-completed-light', '--slotly-owner-chart-no-show-light', '--slotly-owner-chart-cancelled-light',
    '--slotly-owner-chart-completed-dark', '--slotly-owner-chart-no-show-dark', '--slotly-owner-chart-cancelled-dark',
  ]) assert.match(tokens[key], /^#[0-9a-f]{6}$/i);
  assert.notEqual(tokens['--slotly-owner-chart-completed-light'], tokens['--slotly-owner-chart-no-show-light']);
  assert.notEqual(tokens['--slotly-owner-chart-completed-dark'], tokens['--slotly-owner-chart-no-show-dark']);
});

test('normalizes custom accent to a readable button color', () => {
  const tokens = buildOwnerThemeTokens({ scheme: 'custom', accent: '#f5b5c8' });
  assert.match(tokens['--slotly-owner-accent-light'], /^#[0-9a-f]{6}$/i);
  assert.notEqual(tokens['--slotly-owner-accent-light'], '#f5b5c8');
  assert.match(tokens['--slotly-owner-accent-text-light'], /^#(?:ffffff|111827)$/i);
});
