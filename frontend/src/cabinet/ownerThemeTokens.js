import { SCHEMES, darkScale, isHex, lightScale, readableAccent, schemeHex, textOn } from '../lib/accent.js';

function rgbHex(rgb) {
  return '#' + rgb.map((value) => Math.round(value).toString(16).padStart(2, '0')).join('');
}

export function buildOwnerThemeTokens(theme) {
  const accent = theme && theme.scheme === 'custom' && isHex(theme.accent)
    ? readableAccent(theme.accent)
    : schemeHex(theme && theme.scheme);
  const light = lightScale(accent);
  const dark = darkScale(accent);
  const darkAccent = rgbHex(dark[600]);

  return {
    '--slotly-owner-accent-light': accent,
    '--slotly-owner-accent-text-light': textOn(accent),
    '--slotly-owner-accent-dark': darkAccent,
    '--slotly-owner-accent-text-dark': textOn(darkAccent),
    '--slotly-owner-chart-completed-light': rgbHex(light[600]),
    '--slotly-owner-chart-no-show-light': rgbHex(light[400]),
    '--slotly-owner-chart-cancelled-light': rgbHex(light[300]),
    '--slotly-owner-chart-completed-dark': rgbHex(dark[400]),
    '--slotly-owner-chart-no-show-dark': rgbHex(dark[500]),
    '--slotly-owner-chart-cancelled-dark': rgbHex(dark[600]),
  };
}
