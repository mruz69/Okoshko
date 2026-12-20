import { parseSlug } from './format.js';

const REVIEW_START_RE = /^r_([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

/* Convert Telegram start_param (or a web fallback) into a typed launch target. */
export function parseStartParam(value) {
  const raw = String(value || '');
  const match = REVIEW_START_RE.exec(raw);
  return {
    slug: match ? null : parseSlug(raw),
    reviewId: match ? match[1] : null,
  };
}
