const clamp = (value) => Math.max(0, Math.min(255, Math.round(value)));

function parseHex(value) {
  if (typeof value !== 'string' || !/^#[0-9a-f]{6}$/i.test(value)) return [56, 83, 107];
  return [1, 3, 5].map((index) => parseInt(value.slice(index, index + 2), 16));
}

function toHex(rgb) {
  return '#' + rgb.map((value) => clamp(value).toString(16).padStart(2, '0')).join('');
}

export function mixBrandColor(hex, target, amount) {
  const source = parseHex(hex);
  const destination = parseHex(target);
  const ratio = Math.max(0, Math.min(1, Number(amount) || 0));
  return toHex(source.map((value, index) => value + (destination[index] - value) * ratio));
}

export function brandQrPalette(hex) {
  return {
    bg: hex,
    wave1: mixBrandColor(hex, '#ffffff', 0.28),
    wave2: mixBrandColor(hex, '#000000', 0.22),
    wave3: mixBrandColor(hex, '#ffffff', 0.54),
    ink: '#111827',
    cardBorder: mixBrandColor(hex, '#ffffff', 0.18),
  };
}
