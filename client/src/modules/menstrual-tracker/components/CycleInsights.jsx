import {
  Activity,
  ArrowLeftRight,
  CalendarCheck2,
  CalendarClock,
  Droplets,
  Moon,
  Plus,
  Smile,
  Sparkles,
  Sun,
  TrendingUp,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CYCLE_PHASES_INFO,
  MENSTRUAL_CHART_COLORS,
} from '../constants/menstrualConstants';
import {
  formatShortMonth,
  formatYmdDisplay,
  getMoodLabel,
  getRegularityLabel,
  getSymptomLabel,
} from '../utils/cycleUtils';
import { PrivacyNotice } from './PrivacyNotice';

const PHASE_ICONS = {
  menstrual: Droplets,
  follicular: Sun,
  ovulation: Sparkles,
  luteal: Moon,
};

function InsightsTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div
      className="rounded-xl border px-3 py-2 text-xs shadow-xl backdrop-blur-md"
      style={{
        backgroundColor: 'var(--mc-surface)',
        borderColor: 'var(--mc-border)',
        color: 'var(--mc-text)',
      }}
    >
      {label && (
        <p className="mb-1 font-semibold" style={{ color: 'var(--mc-text)' }}>
          {label}
        </p>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={`${entry.name}-${idx}`} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-1.5" style={{ color: 'var(--mc-muted)' }}>
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color || entry.fill || '#F472B6' }}
              />
              {entry.name}
            </span>
            <span className="font-bold" style={{ color: 'var(--mc-text)' }}>
              {entry.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ChartEmptyState({ icon: Icon, title, description, ctaTo, ctaLabel }) {
  return (
    <div
      className="flex h-60 flex-col items-center justify-center rounded-2xl border border-dashed px-4 text-center"
      style={{
        borderColor: 'var(--mc-border)',
        backgroundColor: 'var(--mc-lavender)',
      }}
    >
      <span
        className="flex h-10 w-10 items-center justify-center rounded-xl"
        style={{ backgroundColor: 'var(--mc-surface)', color: 'var(--mc-pink)' }}
      >
        <Icon className="h-5 w-5" />
      </span>
      <p className="mt-2.5 text-xs font-semibold sm:text-sm" style={{ color: 'var(--mc-text)' }}>
        {title}
      </p>
      <p className="mt-1 max-w-xs text-[11px] leading-relaxed" style={{ color: 'var(--mc-muted)' }}>
        {description}
      </p>
      {ctaTo && ctaLabel && (
        <Link
          to={ctaTo}
          className="mt-3 inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-semibold transition hover:opacity-85"
          style={{
            borderColor: 'var(--mc-border)',
            backgroundColor: 'var(--mc-surface)',
            color: 'var(--mc-primary)',
          }}
        >
          <Plus className="h-3 w-3" />
          <span>{ctaLabel}</span>
        </Link>
      )}
    </div>
  );
}

export function CycleInsights({ insights, embedded = false }) {
  const stats = insights?.statistics || {};
  const charts = insights?.charts || {};

  const cycleLengthTrend = (charts.cycleLengthTrend || []).map((item) => ({
    label: formatYmdDisplay(item.startDate),
    cycleLength: item.cycleLength,
  }));

  const periodDurationTrend = (charts.periodDurationTrend || []).map((item) => ({
    label: formatYmdDisplay(item.startDate),
    durationDays: item.durationDays,
  }));

  const symptomFrequency = (charts.symptomFrequency || []).slice(0, 8).map((item) => ({
    name: getSymptomLabel(item.symptom),
    count: item.count,
  }));

  const moodDistribution = (charts.moodDistribution || []).map((item) => ({
    name: getMoodLabel(item.mood),
    value: item.count,
  }));

  const totalMoodEntries = moodDistribution.reduce((sum, item) => sum + item.value, 0);

  const monthlyOverview = (charts.monthlyOverview || []).map((item) => ({
    month: formatShortMonth(item.month),
    periodDays: item.periodDays,
    symptomLogs: item.symptomLogs,
  }));

  const statCards = [
    {
      label: 'Avg Cycle Length',
      value: stats.averageCycleLength ? `${stats.averageCycleLength} days` : '—',
      sub: stats.averageCycleLength ? 'Personalized average' : 'Needs 2+ periods',
      icon: CalendarClock,
      accent: '#8B5CF6',
    },
    {
      label: 'Shortest / Longest',
      value:
        stats.shortestCycle && stats.longestCycle
          ? `${stats.shortestCycle}d / ${stats.longestCycle}d`
          : '—',
      sub: stats.shortestCycle ? 'Observed cycle span' : 'Awaiting cycle interval',
      icon: ArrowLeftRight,
      accent: '#A78BFA',
    },
    {
      label: 'Avg Period Duration',
      value: stats.averagePeriodDuration ? `${stats.averagePeriodDuration} days` : '—',
      sub: 'Completed logs only',
      icon: Droplets,
      accent: '#FB7185',
    },
    {
      label: 'Recorded Periods',
      value: `${stats.recordedCycles ?? 0}`,
      sub: `${stats.completedCycles ?? 0} completed intervals`,
      icon: CalendarCheck2,
      accent: '#F472B6',
    },
    {
      label: 'Cycle Regularity',
      value: getRegularityLabel(stats.regularityStatus),
      sub:
        typeof stats.cycleVariationDays === 'number'
          ? `Variation: ±${stats.cycleVariationDays} days`
          : 'Need 2+ completed cycles',
      icon: Sparkles,
      accent: '#EC4899',
      spanFullMobile: true,
    },
  ];

  return (
    <div className="space-y-5">
      {/* KPI Overview Cards */}
      {!embedded && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className={`mc-card mc-card-hover relative overflow-hidden p-4 ${
                  card.spanFullMobile ? 'col-span-2 sm:col-span-1' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-medium" style={{ color: 'var(--mc-muted)' }}>
                      {card.label}
                    </p>
                    <p className="mt-1 text-lg font-bold tracking-tight sm:text-xl" style={{ color: 'var(--mc-text)' }}>
                      {card.value}
                    </p>
                  </div>
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                    style={{ backgroundColor: 'var(--mc-lavender)', color: card.accent }}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <p className="mt-1.5 text-[10px] font-medium" style={{ color: card.accent }}>
                  {card.sub}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {/* Charts Grid */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* 1. Cycle Length Trend */}
        <div className="mc-card p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold" style={{ color: 'var(--mc-text)' }}>
                Cycle Length Trend
              </h3>
              <p className="text-[11px]" style={{ color: 'var(--mc-muted)' }}>
                Days between consecutive period start dates (historical data).
              </p>
            </div>
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
              style={{ backgroundColor: 'var(--mc-lavender)', color: '#8B5CF6' }}
            >
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>

          {cycleLengthTrend.length === 0 ? (
            <ChartEmptyState
              icon={TrendingUp}
              title="Need 2+ Period Start Dates"
              description="Log at least one earlier period start date so we can calculate the days between cycles."
              ctaTo="/menstrual-tracker/log-period"
              ctaLabel="Log Previous Period"
            />
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={cycleLengthTrend} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="mcCycleAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.38} />
                      <stop offset="95%" stopColor="#F472B6" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="4 4"
                    vertical={false}
                    stroke="rgba(139, 92, 246, 0.14)"
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: 'var(--mc-muted)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: 'var(--mc-muted)' }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip content={<InsightsTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="cycleLength"
                    name="Cycle Length (days)"
                    stroke="#8B5CF6"
                    strokeWidth={3}
                    fill="url(#mcCycleAreaGrad)"
                    dot={{ r: 4.5, fill: '#F472B6', stroke: '#ffffff', strokeWidth: 1.5 }}
                    activeDot={{ r: 6, fill: '#EC4899' }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* 2. Period Duration Trend */}
        <div className="mc-card p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold" style={{ color: 'var(--mc-text)' }}>
                Period Duration Trend
              </h3>
              <p className="text-[11px]" style={{ color: 'var(--mc-muted)' }}>
                Inclusive period length for completed logs (ongoing excluded).
              </p>
            </div>
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
              style={{ backgroundColor: 'var(--mc-lavender)', color: '#FB7185' }}
            >
              <Droplets className="h-4 w-4" />
            </span>
          </div>

          {periodDurationTrend.length === 0 ? (
            <ChartEmptyState
              icon={Droplets}
              title="No Completed Durations Yet"
              description="Add an end date to a logged period to track your bleeding duration over time."
              ctaTo="/menstrual-tracker/history"
              ctaLabel="View Cycle History"
            />
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={periodDurationTrend} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="mcDurationBarGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#FB7185" />
                      <stop offset="100%" stopColor="#EC4899" stopOpacity={0.8} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="4 4"
                    vertical={false}
                    stroke="rgba(244, 114, 182, 0.14)"
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: 'var(--mc-muted)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: 'var(--mc-muted)' }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip content={<InsightsTooltip />} cursor={{ fill: 'rgba(244, 114, 182, 0.08)' }} />
                  <Bar
                    dataKey="durationDays"
                    name="Duration (days)"
                    fill="url(#mcDurationBarGrad)"
                    maxBarSize={44}
                    radius={[10, 10, 4, 4]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* 3. Symptom Frequency */}
        <div className="mc-card p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold" style={{ color: 'var(--mc-text)' }}>
                Symptom Frequency
              </h3>
              <p className="text-[11px]" style={{ color: 'var(--mc-muted)' }}>
                Most commonly logged physical symptoms across your check-ins.
              </p>
            </div>
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
              style={{ backgroundColor: 'var(--mc-lavender)', color: '#F472B6' }}
            >
              <Activity className="h-4 w-4" />
            </span>
          </div>

          {symptomFrequency.length === 0 ? (
            <ChartEmptyState
              icon={Activity}
              title="No Physical Symptoms Logged"
              description="Log daily symptoms like cramps, fatigue, or headaches to spot recurring patterns."
              ctaTo="/menstrual-tracker/symptoms"
              ctaLabel="Log Daily Symptoms"
            />
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={symptomFrequency}
                  layout="vertical"
                  margin={{ top: 4, right: 12, left: 10, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="mcSymptomBarGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#8B5CF6" />
                      <stop offset="100%" stopColor="#F472B6" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="4 4"
                    horizontal={false}
                    stroke="rgba(139, 92, 246, 0.14)"
                  />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: 'var(--mc-muted)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={108}
                    tick={{ fontSize: 11, fill: 'var(--mc-text)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<InsightsTooltip />} cursor={{ fill: 'rgba(139, 92, 246, 0.08)' }} />
                  <Bar
                    dataKey="count"
                    name="Days"
                    fill="url(#mcSymptomBarGrad)"
                    maxBarSize={22}
                    radius={[0, 8, 8, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* 4. Mood Distribution */}
        <div className="mc-card p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold" style={{ color: 'var(--mc-text)' }}>
                Mood Distribution
              </h3>
              <p className="text-[11px]" style={{ color: 'var(--mc-muted)' }}>
                Emotional patterns recorded in your daily symptom entries.
              </p>
            </div>
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
              style={{ backgroundColor: 'var(--mc-lavender)', color: '#A78BFA' }}
            >
              <Smile className="h-4 w-4" />
            </span>
          </div>

          {moodDistribution.length === 0 ? (
            <ChartEmptyState
              icon={Smile}
              title="No Mood Tags Logged"
              description="Track how you feel emotionally each day to understand mood shifts across your cycle."
              ctaTo="/menstrual-tracker/symptoms"
              ctaLabel="Add Mood Log"
            />
          ) : (
            <div className="relative h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={moodDistribution}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={80}
                    paddingAngle={4}
                    stroke="none"
                  >
                    {moodDistribution.map((entry, idx) => (
                      <Cell
                        key={entry.name}
                        fill={MENSTRUAL_CHART_COLORS[idx % MENSTRUAL_CHART_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<InsightsTooltip />} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-6">
                <span className="text-lg font-bold" style={{ color: 'var(--mc-text)' }}>
                  {totalMoodEntries}
                </span>
                <span className="text-[10px]" style={{ color: 'var(--mc-muted)' }}>
                  mood tags
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 5. Monthly Cycle Overview */}
      <div className="mc-card p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold" style={{ color: 'var(--mc-text)' }}>
              Monthly Cycle Overview
            </h3>
            <p className="text-[11px]" style={{ color: 'var(--mc-muted)' }}>
              Recorded period days and daily symptom check-ins per month.
            </p>
          </div>
        </div>

        {monthlyOverview.length === 0 ? (
          <ChartEmptyState
            icon={CalendarCheck2}
            title="No Monthly Activity Yet"
            description="Your recorded period days and daily check-ins will appear here month by month."
            ctaTo="/menstrual-tracker/log-period"
            ctaLabel="Log Period"
          />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyOverview} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="mcMonthlyPeriodGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FB7185" />
                    <stop offset="100%" stopColor="#F472B6" stopOpacity={0.85} />
                  </linearGradient>
                  <linearGradient id="mcMonthlySymGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8B5CF6" />
                    <stop offset="100%" stopColor="#A78BFA" stopOpacity={0.85} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="4 4"
                  vertical={false}
                  stroke="rgba(139, 92, 246, 0.14)"
                />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 11, fill: 'var(--mc-muted)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: 'var(--mc-muted)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<InsightsTooltip />} cursor={{ fill: 'rgba(139, 92, 246, 0.08)' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar
                  dataKey="periodDays"
                  name="Period Days"
                  fill="url(#mcMonthlyPeriodGrad)"
                  maxBarSize={38}
                  radius={[8, 8, 2, 2]}
                />
                <Bar
                  dataKey="symptomLogs"
                  name="Symptom Logs"
                  fill="url(#mcMonthlySymGrad)"
                  maxBarSize={38}
                  radius={[8, 8, 2, 2]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Educational Cycle Phase Guide */}
      {!embedded && (
        <>
          <div className="mc-card p-4 sm:p-5">
            <div className="mb-3.5 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold sm:text-base" style={{ color: 'var(--mc-text)' }}>
                  Understanding Your Cycle Phases
                </h3>
                <p className="text-[11px]" style={{ color: 'var(--mc-muted)' }}>
                  Educational guide to the four phases of a menstrual cycle.
                </p>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {CYCLE_PHASES_INFO.map((phase) => {
                const PhaseIcon = PHASE_ICONS[phase.key] || Sparkles;
                return (
                  <div
                    key={phase.key}
                    className="rounded-2xl border p-4 transition-all hover:translate-y-[-1px]"
                    style={{ borderColor: 'var(--mc-border)', backgroundColor: 'var(--mc-lavender)' }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                          style={{ backgroundColor: 'var(--mc-surface)', color: phase.color }}
                        >
                          <PhaseIcon className="h-4 w-4" />
                        </span>
                        <h4 className="text-xs font-bold sm:text-sm" style={{ color: 'var(--mc-text)' }}>
                          {phase.title}
                        </h4>
                      </div>
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                        style={{
                          backgroundColor: 'var(--mc-surface)',
                          color: phase.color,
                          border: '1px solid var(--mc-border)',
                        }}
                      >
                        {phase.badge}
                      </span>
                    </div>
                    <p className="mt-2.5 text-xs leading-relaxed" style={{ color: 'var(--mc-muted)' }}>
                      {phase.summary}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <PrivacyNotice disclaimer={insights?.disclaimer} />
        </>
      )}
    </div>
  );
}
