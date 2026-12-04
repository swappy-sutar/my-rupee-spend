import { getZonedDateParts, parseDateBoundaryToUtc } from './dateTz.js';

export const MENSTRUAL_TIMEZONE = 'Asia/Kolkata';

const YMD_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export function formatYmd(year, month, day) {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function isValidYmd(ymd) {
  const match = YMD_PATTERN.exec(String(ymd || '').trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() + 1 === month &&
    dt.getUTCDate() === day
  );
}

export function normalizeDateInputToYmd(input, timeZone = MENSTRUAL_TIMEZONE) {
  if (!input) return null;
  const trimmed = String(input).trim();
  if (YMD_PATTERN.test(trimmed)) {
    return isValidYmd(trimmed) ? trimmed : null;
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  const { year, month, day } = getZonedDateParts(parsed, timeZone);
  return formatYmd(year, month, day);
}

export function ymdToUtcMidday(ymd) {
  const match = YMD_PATTERN.exec(String(ymd || '').trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  // 06:30 UTC corresponds to 12:00 PM Asia/Kolkata, preventing timezone day-shift
  return new Date(Date.UTC(year, month, day, 6, 30, 0, 0));
}

export function toYmdInTz(dateValue, timeZone = MENSTRUAL_TIMEZONE) {
  if (!dateValue) return null;
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return null;
  const { year, month, day } = getZonedDateParts(parsed, timeZone);
  return formatYmd(year, month, day);
}

export function getTodayYmd(now = new Date(), timeZone = MENSTRUAL_TIMEZONE) {
  const { year, month, day } = getZonedDateParts(now, timeZone);
  return formatYmd(year, month, day);
}

export function diffDaysYmd(startYmd, endYmd) {
  const s = YMD_PATTERN.exec(startYmd);
  const e = YMD_PATTERN.exec(endYmd);
  if (!s || !e) return null;
  const utcA = Date.UTC(Number(s[1]), Number(s[2]) - 1, Number(s[3]));
  const utcB = Date.UTC(Number(e[1]), Number(e[2]) - 1, Number(e[3]));
  return Math.round((utcB - utcA) / (24 * 60 * 60 * 1000));
}

export function addDaysYmd(ymd, deltaDays) {
  const m = YMD_PATTERN.exec(ymd);
  if (!m) return null;
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + deltaDays));
  return formatYmd(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function getMonthDaysYmdList(year, month) {
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const list = [];
  for (let day = 1; day <= daysInMonth; day += 1) {
    list.push(formatYmd(year, month, day));
  }
  return list;
}

export function getMonthUtcBounds(year, month, timeZone = MENSTRUAL_TIMEZONE) {
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const firstYmd = formatYmd(year, month, 1);
  const lastYmd = formatYmd(year, month, daysInMonth);
  return {
    firstYmd,
    lastYmd,
    startUtc: parseDateBoundaryToUtc(firstYmd, 'start', timeZone),
    endUtc: parseDateBoundaryToUtc(lastYmd, 'end', timeZone),
  };
}
