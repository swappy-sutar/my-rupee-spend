export const MENSTRUAL_NAV_ITEMS = [
  { to: '/menstrual-tracker', label: 'Dashboard', end: true },
  { to: '/menstrual-tracker/calendar', label: 'Cycle Calendar' },
  { to: '/menstrual-tracker/symptoms', label: 'Daily Symptoms' },
  { to: '/menstrual-tracker/history', label: 'Cycle History' },
];

export const FLOW_OPTIONS = [
  { value: 'spotting', label: 'Spotting', color: '#F9A8D4' },
  { value: 'light', label: 'Light', color: '#F472B6' },
  { value: 'medium', label: 'Medium', color: '#FB7185' },
  { value: 'heavy', label: 'Heavy', color: '#E11D48' },
];

export const DAILY_FLOW_OPTIONS = [
  ...FLOW_OPTIONS,
  { value: 'no_flow', label: 'No Flow', color: '#A78BFA' },
];

export const PHYSICAL_SYMPTOM_OPTIONS = [
  { value: 'cramps', label: 'Cramps' },
  { value: 'headache', label: 'Headache' },
  { value: 'bloating', label: 'Bloating' },
  { value: 'breast_tenderness', label: 'Breast Tenderness' },
  { value: 'acne', label: 'Acne' },
  { value: 'back_pain', label: 'Back Pain' },
  { value: 'fatigue', label: 'Fatigue' },
  { value: 'nausea', label: 'Nausea' },
  { value: 'constipation', label: 'Constipation' },
  { value: 'diarrhea', label: 'Diarrhea' },
  { value: 'pelvic_pain', label: 'Pelvic Pain' },
  { value: 'appetite_changes', label: 'Appetite Changes' },
  { value: 'other', label: 'Other' },
];

export const MOOD_OPTIONS = [
  { value: 'happy', label: 'Happy', color: '#F472B6' },
  { value: 'calm', label: 'Calm', color: '#A78BFA' },
  { value: 'sad', label: 'Sad', color: '#818CF8' },
  { value: 'anxious', label: 'Anxious', color: '#C084FC' },
  { value: 'irritable', label: 'Irritable', color: '#FB7185' },
  { value: 'emotional', label: 'Emotional', color: '#E879F9' },
  { value: 'stressed', label: 'Stressed', color: '#F43F5E' },
  { value: 'low_energy', label: 'Low Energy', color: '#94A3B8' },
  { value: 'other', label: 'Other', color: '#8B5CF6' },
];

export const CYCLE_PHASES_INFO = [
  {
    key: 'menstrual',
    title: 'Menstrual Phase',
    badge: 'Period Days',
    color: '#FB7185',
    summary:
      'The days you are bleeding. Rest, stay hydrated, and log your flow or cramps to spot your personal patterns.',
  },
  {
    key: 'follicular',
    title: 'Follicular Phase (Est.)',
    badge: 'After Period',
    color: '#A78BFA',
    summary:
      'Right after your period ends, your body prepares to release an egg. Energy often rises and pregnancy chance is lower early on.',
  },
  {
    key: 'ovulation',
    title: 'Ovulation Window (Est.)',
    badge: 'High Fertility',
    color: '#F472B6',
    summary:
      'The days around egg release when pregnancy is most likely. Estimated from your past cycle lengths (not medically confirmed).',
  },
  {
    key: 'luteal',
    title: 'Luteal Phase (Est.)',
    badge: 'Before Next Period',
    color: '#8B5CF6',
    summary:
      'After ovulation until your next period starts. Pregnancy chance is typically lower, and PMS symptoms like bloating or mood shifts may appear.',
  },
];

export const MENSTRUAL_CHART_COLORS = [
  '#8B5CF6',
  '#F472B6',
  '#FB7185',
  '#A78BFA',
  '#C084FC',
  '#E879F9',
  '#F9A8D4',
  '#6D28D9',
];
