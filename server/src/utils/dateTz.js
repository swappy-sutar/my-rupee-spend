const TIMEZONE_OFFSET_MINUTES = {
  'Asia/Kolkata': 330, // UTC+05:30
  UTC: 0,
  'Asia/Dubai': 240,
  'Asia/Singapore': 480,
};

export function getTimeZoneOffsetMinutes(timeZone = 'Asia/Kolkata', referenceDate = new Date()) {
  if (Object.prototype.hasOwnProperty.call(TIMEZONE_OFFSET_MINUTES, timeZone)) {
    return TIMEZONE_OFFSET_MINUTES[timeZone];
  }

  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      timeZoneName: 'shortOffset',
    });
    const part = formatter.formatToParts(referenceDate).find((p) => p.type === 'timeZoneName');
    const match = /GMT([+-])(\d{1,2})(?::?(\d{2}))?/.exec(part?.value || '');
    if (!match) return 330;
    const sign = match[1] === '-' ? -1 : 1;
    const hours = Number(match[2] || 0);
    const mins = Number(match[3] || 0);
    return sign * (hours * 60 + mins);
  } catch {
    return 330;
  }
}

export function getZonedDateParts(utcDate = new Date(), timeZone = 'Asia/Kolkata') {
  const offsetMs = getTimeZoneOffsetMinutes(timeZone, utcDate) * 60 * 1000;
  const shifted = new Date(utcDate.getTime() + offsetMs);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1, // 1..12
    day: shifted.getUTCDate(),
    dayOfWeek: shifted.getUTCDay(), // 0 (Sun) .. 6 (Sat)
  };
}

function formatYmd(year, month, day) {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function parseDateBoundaryToUtc(dateInput, boundary = 'start', timeZone = 'Asia/Kolkata') {
  if (!dateInput) return null;

  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateInput).trim());
  if (!dateOnlyMatch) {
    const parsed = new Date(dateInput);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  const year = Number(dateOnlyMatch[1]);
  const month = Number(dateOnlyMatch[2]) - 1;
  const day = Number(dateOnlyMatch[3]);

  const utcMidnight = Date.UTC(year, month, day, 0, 0, 0, 0);
  const check = new Date(utcMidnight);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  const offsetMinutes = getTimeZoneOffsetMinutes(timeZone, new Date(utcMidnight));
  const offsetMs = offsetMinutes * 60 * 1000;

  if (boundary === 'end') {
    return new Date(utcMidnight + 24 * 60 * 60 * 1000 - 1 - offsetMs);
  }

  return new Date(utcMidnight - offsetMs);
}

export function getReportingPeriodRange(
  period = 'this_month',
  { startDate, endDate, now = new Date() } = {},
  timeZone = 'Asia/Kolkata'
) {
  const { year, month, day, dayOfWeek } = getZonedDateParts(now, timeZone);

  let startYmd;
  let endYmd;

  switch (period) {
    case 'today': {
      startYmd = formatYmd(year, month, day);
      endYmd = startYmd;
      break;
    }
    case 'this_week': {
      // Monday-start week in user timezone
      const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
      const monday = new Date(Date.UTC(year, month - 1, day - diffToMonday));
      const sunday = new Date(Date.UTC(year, month - 1, day - diffToMonday + 6));
      startYmd = formatYmd(monday.getUTCFullYear(), monday.getUTCMonth() + 1, monday.getUTCDate());
      endYmd = formatYmd(sunday.getUTCFullYear(), sunday.getUTCMonth() + 1, sunday.getUTCDate());
      break;
    }
    case 'last_month': {
      const firstOfLastMonth = new Date(Date.UTC(year, month - 2, 1));
      const lastOfLastMonth = new Date(Date.UTC(year, month - 1, 0));
      startYmd = formatYmd(
        firstOfLastMonth.getUTCFullYear(),
        firstOfLastMonth.getUTCMonth() + 1,
        1
      );
      endYmd = formatYmd(
        lastOfLastMonth.getUTCFullYear(),
        lastOfLastMonth.getUTCMonth() + 1,
        lastOfLastMonth.getUTCDate()
      );
      break;
    }
    case 'this_year': {
      startYmd = `${year}-01-01`;
      endYmd = `${year}-12-31`;
      break;
    }
    case 'custom': {
      startYmd = startDate || formatYmd(year, month, 1);
      endYmd = endDate || formatYmd(year, month, day);
      break;
    }
    case 'this_month':
    default: {
      const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
      startYmd = formatYmd(year, month, 1);
      endYmd = formatYmd(year, month, lastDay);
      break;
    }
  }

  const startUtc = parseDateBoundaryToUtc(startYmd, 'start', timeZone);
  const endUtc = parseDateBoundaryToUtc(endYmd, 'end', timeZone);
  const dayCount = Math.max(
    1,
    Math.round((endUtc.getTime() - startUtc.getTime() + 1) / (24 * 60 * 60 * 1000))
  );

  return {
    period,
    timeZone,
    startYmd,
    endYmd,
    startUtc,
    endUtc,
    dayCount,
  };
}
