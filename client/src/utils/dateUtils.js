export function formatUtcToTimezone(utcDate, timeZone = 'Asia/Kolkata') {
  if (!utcDate) return '';
  const date = new Date(utcDate);
  if (Number.isNaN(date.getTime())) return '';

  return new Intl.DateTimeFormat('en-IN', {
    timeZone,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatUtcDateTime(utcDate, timeZone = 'Asia/Kolkata') {
  if (!utcDate) return '';
  const date = new Date(utcDate);
  if (Number.isNaN(date.getTime())) return '';

  return new Intl.DateTimeFormat('en-IN', {
    timeZone,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function toDateInputValue(utcDate, timeZone = 'Asia/Kolkata') {
  const date = utcDate ? new Date(utcDate) : new Date();
  if (Number.isNaN(date.getTime())) return '';

  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;
  return `${year}-${month}-${day}`;
}

export function dateInputToUtcIso(dateInput) {
  if (!dateInput) return new Date().toISOString();
  // Noon IST (06:30 UTC) prevents calendar date shift across timezones
  return new Date(`${dateInput}T06:30:00.000Z`).toISOString();
}

export function formatUtcTime(utcDate, timeZone = 'Asia/Kolkata') {
  if (!utcDate) return '';
  const date = new Date(utcDate);
  if (Number.isNaN(date.getTime())) return '';

  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

export function formatDayGroupLabel(ymd, timeZone = 'Asia/Kolkata') {
  if (!ymd) return '';
  const now = new Date();
  const todayYmd = toDateInputValue(now, timeZone);
  if (ymd === todayYmd) return 'Today';

  const yesterdayYmd = toDateInputValue(new Date(now.getTime() - 86400000), timeZone);
  if (ymd === yesterdayYmd) return 'Yesterday';

  const date = new Date(`${ymd}T06:30:00.000Z`);
  if (Number.isNaN(date.getTime())) return ymd;

  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    month: 'short',
    day: 'numeric',
  }).format(date);
}
