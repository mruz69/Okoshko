import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTelegramShareUrl } from './telegramShare.js';

test('builds a Telegram share link with the booking URL and message', () => {
  const result = new URL(buildTelegramShareUrl('https://t.me/slotlyby_bot/app?startapp=studio', 'Онлайн-запись: Студия'));
  assert.equal(result.origin, 'https://t.me');
  assert.equal(result.pathname, '/share/url');
  assert.equal(result.searchParams.get('url'), 'https://t.me/slotlyby_bot/app?startapp=studio');
  assert.equal(result.searchParams.get('text'), 'Онлайн-запись: Студия');
});

test('omits empty optional share text', () => {
  const result = new URL(buildTelegramShareUrl('https://example.com/booking'));
  assert.equal(result.searchParams.get('url'), 'https://example.com/booking');
  assert.equal(result.searchParams.has('text'), false);
});
