import {
  DAILY_FLOW_OPTIONS,
  MOOD_OPTIONS,
  PHYSICAL_SYMPTOM_OPTIONS,
} from '../constants/menstrualConstants';

export function getTodayIstYmd() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value;
  const m = parts.find((p) => p.type === 'month')?.value;
  const d = parts.find((p) => p.type === 'day')?.value;
  return `${y}-${m}-${d}`;
}

export function formatYmdDisplay(ymd) {
  if (!ymd) return '—';
  const dt = new Date(`${ymd}T06:30:00.000Z`);
  if (Number.isNaN(dt.getTime())) return ymd;
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(dt);
}

export function formatMonthYear(year, month) {
  const dt = new Date(Date.UTC(year, month - 1, 15, 6, 30, 0));
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    month: 'long',
    year: 'numeric',
  }).format(dt);
}

export function formatShortMonth(ym) {
  if (!ym || !/^\d{4}-\d{2}$/.test(ym)) return ym || '';
  const [y, m] = ym.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, 15, 6, 30, 0));
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    month: 'short',
    year: '2-digit',
  }).format(dt);
}

export function getFlowLabel(val) {
  if (!val) return 'Not specified';
  return DAILY_FLOW_OPTIONS.find((o) => o.value === val)?.label || val;
}

export function getSymptomLabel(val) {
  return PHYSICAL_SYMPTOM_OPTIONS.find((o) => o.value === val)?.label || val;
}

export function getMoodLabel(val) {
  return MOOD_OPTIONS.find((o) => o.value === val)?.label || val;
}

export function getRegularityLabel(status) {
  switch (status) {
    case 'very_regular':
      return 'Very Consistent';
    case 'regular':
      return 'Mostly Regular';
    case 'irregular':
      return 'Variable';
    default:
      return 'Building History';
  }
}
