import { getTimeZoneOffsetMinutes, getZonedDateParts } from './dateTz.js';

export function getZonedYmd(utcDate, timeZone = 'Asia/Kolkata') {
  const { year, month, day } = getZonedDateParts(new Date(utcDate), timeZone);
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function buildOccurrenceKey(recurringExpenseId, occurrenceDate, timeZone = 'Asia/Kolkata') {
  return `${String(recurringExpenseId)}:${getZonedYmd(occurrenceDate, timeZone)}`;
}

export function getNextOccurrenceDate(currentUtcDate, frequency, timeZone = 'Asia/Kolkata') {
  const current = new Date(currentUtcDate);
  const offsetMs = getTimeZoneOffsetMinutes(timeZone, current) * 60 * 1000;
  const shifted = new Date(current.getTime() + offsetMs);

  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth(); // 0-indexed
  const day = shifted.getUTCDate();
  const hours = shifted.getUTCHours();
  const minutes = shifted.getUTCMinutes();
  const seconds = shifted.getUTCSeconds();

  let targetYear = year;
  let targetMonth = month;
  let targetDay = day;

  if (frequency === 'daily') {
    const next = new Date(Date.UTC(year, month, day + 1, hours, minutes, seconds));
    return new Date(next.getTime() - offsetMs);
  }

  if (frequency === 'weekly') {
    const next = new Date(Date.UTC(year, month, day + 7, hours, minutes, seconds));
    return new Date(next.getTime() - offsetMs);
  }

  if (frequency === 'monthly') {
    targetMonth += 1;
    if (targetMonth > 11) {
      targetYear += 1;
      targetMonth = 0;
    }
    const maxDayInMonth = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
    targetDay = Math.min(day, maxDayInMonth);
    const next = new Date(Date.UTC(targetYear, targetMonth, targetDay, hours, minutes, seconds));
    return new Date(next.getTime() - offsetMs);
  }

  if (frequency === 'yearly') {
    targetYear += 1;
    const maxDayInMonth = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
    targetDay = Math.min(day, maxDayInMonth);
    const next = new Date(Date.UTC(targetYear, targetMonth, targetDay, hours, minutes, seconds));
    return new Date(next.getTime() - offsetMs);
  }

  throw new Error(`Unsupported recurring frequency: ${frequency}`);
}
