const MS_PER_DAY = 86_400_000;

function isValidTimeZone(timeZone: string): boolean {
  try {
    Intl.DateTimeFormat('en-US', { timeZone });
    return true;
  } catch {
    return false;
  }
}

/**
 * Calendar-day index for an instant in a time zone.
 * Uses the zone's year/month/day rather than elapsed milliseconds, so DST
 * transitions cannot turn a same-day or next-day due date into the wrong count.
 */
export function calendarDayIndex(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const year = Number(parts.find((part) => part.type === 'year')?.value);
  const month = Number(parts.find((part) => part.type === 'month')?.value);
  const day = Number(parts.find((part) => part.type === 'day')?.value);

  return Math.floor(Date.UTC(year, month - 1, day) / MS_PER_DAY);
}

/**
 * Whole calendar days from today until dueDate.
 * Due dates are stored as calendar dates (UTC midnight). Today is evaluated
 * in the configured time zone. Missing or invalid dates return null.
 * Today is 0, future dates are positive, and overdue dates are negative.
 */
export function daysRemainingUntil(
  dueDate: Date | null | undefined,
  now: Date = new Date(),
  timeZone = 'UTC',
): number | null {
  if (dueDate == null || Number.isNaN(dueDate.getTime()) || Number.isNaN(now.getTime())) {
    return null;
  }

  const zone = timeZone && isValidTimeZone(timeZone) ? timeZone : 'UTC';
  const dueDay = calendarDayIndex(dueDate, 'UTC');
  const today = calendarDayIndex(now, zone);
  return dueDay - today;
}
