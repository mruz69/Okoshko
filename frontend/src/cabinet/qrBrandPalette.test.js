import test from 'node:test';
import assert from 'node:assert/strict';
import { brandQrPalette, mixBrandColor } from './qrBrandPalette.js';

test('brand QR palette derives all poster accents from selected brand color', () => {
  const palette = brandQrPalette('#38536b');
  assert.equal(palette.bg, '#38536b');
  assert.notEqual(palette.wave1, '#5147C9');
  assert.notEqual(palette.wave2, '#FF7F9E');
  assert.notEqual(palette.wave3, '#FFD36B');
  assert.notEqual(palette.cardBorder, palette.bg);
});

test('brand QR palette changes when the business accent changes', () => {
  assert.notDeepEqual(brandQrPalette('#38536b'), brandQrPalette('#7c3aed'));
});

test('brand color mixing clamps invalid ratios and accepts a safe fallback', () => {
  assert.equal(mixBrandColor('invalid', '#ffffff', 0), '#38536b');
  assert.equal(mixBrandColor('#000000', '#ffffff', 2), '#ffffff');
  assert.equal(mixBrandColor('#000000', '#ffffff', -1), '#000000');
});
