export function buildTelegramShareUrl(url, text = '') {
  const params = new URLSearchParams();
  params.set('url', url);
  if (text) params.set('text', text);
  return 'https://t.me/share/url?' + params.toString();
}
