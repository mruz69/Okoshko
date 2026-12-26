export const MAX_BUSINESSES = 3;

export function isBusinessLimitReached(businesses, max = MAX_BUSINESSES) {
  return Array.isArray(businesses) && businesses.length >= max;
}
