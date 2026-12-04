import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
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

export function CycleInsights({ insights }) {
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

  const monthlyOverview = (charts.monthlyOverview || []).map((item) => ({
    month: formatShortMonth(item.month),
    periodDays: item.periodDays,
    symptomLogs: item.symptomLogs,
  }));

  const statCards = [
    {
      label: 'Avg Cycle Length',
      value: stats.averageCycleLength ? `${stats.averageCycleLength} days` : '—',
    },
    {
      label: 'Shortest / Longest',
      value:
        stats.shortestCycle && stats.longestCycle
          ? `${stats.shortestCycle}d / ${stats.longestCycle}d`
          : '—',
    },
    {
      label: 'Avg Period Duration',
      value: stats.averagePeriodDuration ? `${stats.averagePeriodDuration} days` : '—',
    },
    {
      label: 'Recorded Periods',
      value: `${stats.recordedCycles ?? 0}`,
      sub: `${stats.completedCycles ?? 0} completed intervals`,
    },
    {
      label: 'Cycle Regularity',
      value: getRegularityLabel(stats.regularityStatus),
      sub:
        typeof stats.cycleVariationDays === 'number'
          ? `Variation: ±${stats.cycleVariationDays} days`
          : 'Need 2+ completed cycles',
    },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {statCards.map((card) => (
          <div key={card.label} className="mc-card p-4">
            <p className="text-[11px] font-medium" style={{ color: 'var(--mc-muted)' }}>
              {card.label}
            </p>
            <p className="mt-1 text-base font-bold sm:text-lg" style={{ color: 'var(--mc-text)' }}>
              {card.value}
            </p>
            {card.sub && (
              <p className="mt-0.5 text-[10px]" style={{ color: 'var(--mc-primary)' }}>
                {card.sub}
              </p>
            )}
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="mc-card p-4 sm:p-5">
          <h3 className="mb-1 text-sm font-bold" style={{ color: 'var(--mc-text)' }}>
            Cycle Length Trend
          </h3>
          <p className="mb-3 text-[11px]" style={{ color: 'var(--mc-muted)' }}>
            Days between consecutive period start dates (actual historical data).
          </p>
          {cycleLengthTrend.length === 0 ? (
            <p className="py-10 text-center text-xs" style={{ color: 'var(--mc-muted)' }}>
              Log at least 2 period start dates to view cycle length trends.
            </p>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={cycleLengthTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(139, 92, 246, 0.16)" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#8B5CF6" />
                  <YAxis tick={{ fontSize: 11 }} stroke="#8B5CF6" allowDecimals={false} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="cycleLength"
                    name="Cycle Length (days)"
                    stroke="#8B5CF6"
                    strokeWidth={3}
                    dot={{ r: 4, fill: '#F472B6' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="mc-card p-4 sm:p-5">
          <h3 className="mb-1 text-sm font-bold" style={{ color: 'var(--mc-text)' }}>
            Period Duration Trend
          </h3>
          <p className="mb-3 text-[11px]" style={{ color: 'var(--mc-muted)' }}>
            Inclusive period length for completed logs (ongoing periods excluded).
          </p>
          {periodDurationTrend.length === 0 ? (
            <p className="py-10 text-center text-xs" style={{ color: 'var(--mc-muted)' }}>
              Complete a period log with both start and end dates to see duration trends.
            </p>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={periodDurationTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(244, 114, 182, 0.16)" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#F472B6" />
                  <YAxis tick={{ fontSize: 11 }} stroke="#F472B6" allowDecimals={false} />
                  <Tooltip />
                  <Bar
                    dataKey="durationDays"
                    name="Duration (days)"
                    fill="#FB7185"
                    radius={[8, 8, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="mc-card p-4 sm:p-5">
          <h3 className="mb-1 text-sm font-bold" style={{ color: 'var(--mc-text)' }}>
            Symptom Frequency
          </h3>
          <p className="mb-3 text-[11px]" style={{ color: 'var(--mc-muted)' }}>
            Most commonly logged physical symptoms across your daily check-ins.
          </p>
          {symptomFrequency.length === 0 ? (
            <p className="py-10 text-center text-xs" style={{ color: 'var(--mc-muted)' }}>
              No physical symptoms logged yet.
            </p>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={symptomFrequency} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(139, 92, 246, 0.16)" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} stroke="#8B5CF6" />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={100}
                    tick={{ fontSize: 11 }}
                    stroke="#8B5CF6"
                  />
                  <Tooltip />
                  <Bar dataKey="count" name="Days" fill="#F472B6" radius={[0, 8, 8, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="mc-card p-4 sm:p-5">
          <h3 className="mb-1 text-sm font-bold" style={{ color: 'var(--mc-text)' }}>
            Mood Distribution
          </h3>
          <p className="mb-3 text-[11px]" style={{ color: 'var(--mc-muted)' }}>
            Emotional patterns recorded in your daily symptom entries.
          </p>
          {moodDistribution.length === 0 ? (
            <p className="py-10 text-center text-xs" style={{ color: 'var(--mc-muted)' }}>
              No mood tags logged yet.
            </p>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={moodDistribution}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={48}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {moodDistribution.map((entry, idx) => (
                      <Cell
                        key={entry.name}
                        fill={MENSTRUAL_CHART_COLORS[idx % MENSTRUAL_CHART_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="mc-card p-4 sm:p-5">
        <h3 className="mb-1 text-sm font-bold" style={{ color: 'var(--mc-text)' }}>
          Monthly Cycle Overview
        </h3>
        <p className="mb-3 text-[11px]" style={{ color: 'var(--mc-muted)' }}>
          Recorded period days and daily symptom logs per month.
        </p>
        {monthlyOverview.length === 0 ? (
          <p className="py-8 text-center text-xs" style={{ color: 'var(--mc-muted)' }}>
            Start logging periods or symptoms to see your monthly overview.
          </p>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyOverview}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(139, 92, 246, 0.16)" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="#8B5CF6" />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="#8B5CF6" />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="periodDays" name="Period Days" fill="#FB7185" radius={[6, 6, 0, 0]} />
                <Bar dataKey="symptomLogs" name="Symptom Logs" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="mc-card p-4 sm:p-5">
        <h3 className="mb-3 text-sm font-bold sm:text-base" style={{ color: 'var(--mc-text)' }}>
          Cycle Phase Guide
        </h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {CYCLE_PHASES_INFO.map((phase) => (
            <div
              key={phase.key}
              className="rounded-xl border p-3.5"
              style={{ borderColor: 'var(--mc-border)', backgroundColor: 'var(--mc-lavender)' }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: phase.color }}
                  />
                  <h4 className="text-xs font-bold sm:text-sm" style={{ color: 'var(--mc-text)' }}>
                    {phase.title}
                  </h4>
                </div>
                <span className="text-[10px] font-medium" style={{ color: 'var(--mc-primary)' }}>
                  {phase.badge}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--mc-muted)' }}>
                {phase.summary}
              </p>
            </div>
          ))}
        </div>
      </div>

      <PrivacyNotice disclaimer={insights?.disclaimer} />
    </div>
  );
}
