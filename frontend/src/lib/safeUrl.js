/* Strict URL parsing for untrusted business/customer supplied links. */
export function safeHttpsUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:' || !url.hostname || url.username || url.password) return null;
    return url.href;
  } catch {
    return null;
  }
}

export function safeImageUrl(value) {
  return safeHttpsUrl(value);
}

export function safeNavigationUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  const raw = value.trim();
  if (/^tel:\+?[0-9().\s-]{3,30}$/i.test(raw)) return raw;
  if (/^tg:\/\/user\?id=\d+$/i.test(raw)) return raw;
  return safeHttpsUrl(raw);
}
