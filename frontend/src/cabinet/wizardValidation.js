const TIME_RE = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

function validTime(value) {
  return typeof value === 'string' && TIME_RE.test(value);
}

/**
 * Validates the weekly schedule before onboarding advances to the final step.
 * Returns a stable error code or null when at least one usable workday exists.
 */
export function validateWeek(week) {
  if (!week || typeof week !== 'object' || Array.isArray(week)) return 'no_work_days';

  const activeDays = Object.entries(week)
    .filter(([key, day]) => /^[1-7]$/.test(key) && day && typeof day === 'object' && day.on === true)
    .map(([, day]) => day);
  if (activeDays.length === 0) return 'no_work_days';

  for (const day of activeDays) {
    if (!validTime(day.start) || !validTime(day.end) || day.end <= day.start) return 'invalid_time';
    if (day.br && (!validTime(day.bs) || !validTime(day.be) || day.be <= day.bs)) return 'invalid_time';
  }

  return null;
}
