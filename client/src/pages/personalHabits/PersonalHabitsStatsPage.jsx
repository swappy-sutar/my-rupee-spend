import { Clock, Flame, Heart, SlidersHorizontal, Sparkles, Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { HabitHeader } from '../../components/personalHabits/HabitHeader';
import { HABIT_MOODS, HABIT_TIMES } from '../../constants/personalHabitConstants';
import { usePersonalHabitStore } from '../../store/usePersonalHabitStore';

const PERIODS = [
  { value: 'this_month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
  { value: 'last_3_months', label: 'Last 3 Months' },
  { value: 'this_year', label: 'This Year' },
  { value: 'all_time', label: 'All Time' },
];

function getMoodLabel(value) {
  return HABIT_MOODS.find((m) => m.value === value)?.label || value;
}

function getTimeLabel(value) {
  return HABIT_TIMES.find((t) => t.value === value)?.label || value;
}

function formatMonthLabel(ym) {
  if (!ym || !ym.includes('-')) return ym;
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, (m || 1) - 1, 1);
  if (Number.isNaN(d.getTime())) return ym;
  return new Intl.DateTimeFormat('en-IN', { month: 'short', year: 'numeric' }).format(d);
}

export function PersonalHabitsStatsPage() {
  const { statistics, partner, isLoadingStats, fetchStatistics } = usePersonalHabitStore();
  const [period, setPeriod] = useState('this_month');
  const [scope, setScope] = useState('all');
  const [showFilters, setShowFilters] = useState(false);

  const activeFilterCount = (period !== 'this_month' ? 1 : 0) + (scope !== 'all' ? 1 : 0);

  useEffect(() => {
    fetchStatistics({ period, scope });
  }, [period, scope, fetchStatistics]);

  const summary = statistics?.summary || {
    totalCount: 0,
    mineCount: 0,
    partnerCount: 0,
    avgSatisfaction: 0,
    avgDurationMinutes: 0,
  };

  const partnerLabel = partner?.name || 'Partner';
  const totalForSplit = summary.mineCount + summary.partnerCount;
  const minePct = totalForSplit > 0 ? Math.round((summary.mineCount / totalForSplit) * 100) : 50;
  const partnerPct = totalForSplit > 0 ? 100 - minePct : 50;

  const maxMoodCount = Math.max(1, ...(statistics?.byMood || []).map((m) => m.count));
  const maxTimeCount = Math.max(1, ...(statistics?.byTimeOfDay || []).map((t) => t.count));

  const filterButton = (
    <button
      type="button"
      onClick={() => setShowFilters((prev) => !prev)}
      aria-label="Toggle filters"
      aria-expanded={showFilters}
      className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-2xl border px-3 text-xs font-medium transition ${
        showFilters || activeFilterCount > 0
          ? 'border-pink-500/60 bg-pink-500/15 text-pink-300'
          : 'border-sw-border bg-sw-surface text-sw-muted hover:text-sw-text'
      }`}
    >
      <SlidersHorizontal className="h-4 w-4" />
      <span className="hidden sm:inline">Filters</span>
      {activeFilterCount > 0 && (
        <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-pink-500 px-1 text-[10px] font-bold text-white">
          {activeFilterCount}
        </span>
      )}
    </button>
  );

  return (
    <div className="space-y-5 pb-6">
      <HabitHeader
        title="Habit Statistics"
        subtitle="Compare vibes, moods & naughty insights together"
        showBack
        rightAction={filterButton}
      />

      {/* Collapsible Filter Panel */}
      {showFilters && (
        <div className="rm-card space-y-3 border-pink-500/20 p-4">
            <div className="flex flex-wrap gap-2">
              {PERIODS.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => setPeriod(p.value)}
                  style={
                    period === p.value
                      ? { background: 'linear-gradient(135deg, #DB2777 0%, #9333EA 100%)' }
                      : undefined
                  }
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                    period === p.value
                      ? 'text-white shadow-sm'
                      : 'border border-sw-border bg-sw-bg text-sw-muted hover:text-sw-text'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-full border border-pink-500/20 bg-sw-bg p-1">
                {[
                  { value: 'all', label: 'Both (Shared)' },
                  { value: 'mine', label: 'My Records' },
                  { value: 'partner', label: partnerLabel },
                ].map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setScope(item.value)}
                    style={
                      scope === item.value
                        ? { background: 'linear-gradient(135deg, #DB2777 0%, #9333EA 100%)' }
                        : undefined
                    }
                    className={`rounded-full px-3.5 py-1 text-xs font-medium transition ${
                      scope === item.value
                        ? 'text-white shadow-sm'
                        : 'text-sw-muted hover:text-sw-text'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setPeriod('this_month');
                    setScope('all');
                  }}
                  className="text-xs font-medium text-pink-400 hover:underline"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
      )}

      {isLoadingStats ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="rm-card h-24 animate-pulse bg-sw-surface/60" />
          ))}
        </div>
      ) : (
        <>
          {/* Gradient KPI Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rm-card border-pink-500/25 bg-gradient-to-br from-pink-500/15 to-purple-500/5 p-3.5">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-medium text-sw-muted">Total Sessions</p>
                <Flame className="h-4 w-4 text-pink-400" />
              </div>
              <p className="mt-1.5 text-2xl font-bold text-sw-text">{summary.totalCount}</p>
            </div>

            <div className="rm-card border-violet-500/25 bg-gradient-to-br from-violet-500/15 to-pink-500/5 p-3.5">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-medium text-sw-muted">You vs {partnerLabel}</p>
                <Heart className="h-4 w-4 text-pink-400" />
              </div>
              <p className="mt-1.5 text-lg font-bold text-sw-text">
                <span className="text-violet-300">{summary.mineCount}</span>
                <span className="mx-1.5 text-sw-muted">/</span>
                <span className="text-pink-400">{summary.partnerCount}</span>
              </p>
              <div className="mt-2 flex h-1.5 w-full overflow-hidden rounded-full bg-sw-bg">
                <div
                  style={{ width: `${minePct}%` }}
                  className="bg-gradient-to-r from-violet-500 to-purple-400"
                />
                <div
                  style={{ width: `${partnerPct}%` }}
                  className="bg-gradient-to-r from-pink-500 to-rose-400"
                />
              </div>
            </div>

            <div className="rm-card border-amber-500/25 bg-gradient-to-br from-amber-500/15 to-pink-500/5 p-3.5">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-medium text-sw-muted">Avg Satisfaction</p>
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              </div>
              <p className="mt-1.5 text-2xl font-bold text-amber-400">
                {summary.avgSatisfaction || '—'}
                <span className="ml-1 text-xs font-medium text-sw-muted">/ 5</span>
              </p>
            </div>

            <div className="rm-card border-emerald-500/25 bg-gradient-to-br from-emerald-500/15 to-teal-500/5 p-3.5">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-medium text-sw-muted">Avg Duration</p>
                <Clock className="h-4 w-4 text-emerald-400" />
              </div>
              <p className="mt-1.5 text-2xl font-bold text-emerald-400">
                {summary.avgDurationMinutes ? `${summary.avgDurationMinutes}m` : '—'}
              </p>
            </div>
          </div>

          {/* Monthly Trend Chart */}
          <div className="rm-card border-pink-500/20 p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-sw-text">Monthly Comparison 🔥</h2>
              <span className="text-[11px] text-sw-muted">You vs {partnerLabel}</span>
            </div>
            {statistics?.monthlyTrend?.length ? (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={statistics.monthlyTrend}
                    barGap={8}
                    margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="habitYouGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#a855f7" />
                        <stop offset="100%" stopColor="#7c3aed" stopOpacity={0.85} />
                      </linearGradient>
                      <linearGradient id="habitPartnerGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#ec4899" />
                        <stop offset="100%" stopColor="#db2777" stopOpacity={0.85} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      vertical={false}
                      strokeDasharray="3 3"
                      stroke="rgba(236,72,153,0.12)"
                    />
                    <XAxis
                      dataKey="month"
                      tickFormatter={formatMonthLabel}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: '#94a3b8' }}
                    />
                    <YAxis
                      allowDecimals={false}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: '#94a3b8' }}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(236, 72, 153, 0.08)', radius: 10 }}
                      labelFormatter={formatMonthLabel}
                      contentStyle={{
                        backgroundColor: 'rgba(24, 16, 36, 0.95)',
                        border: '1px solid rgba(236,72,153,0.35)',
                        borderRadius: '14px',
                        fontSize: '12px',
                        boxShadow: '0 10px 25px rgba(0,0,0,0.35)',
                      }}
                    />
                    <Legend
                      iconType="circle"
                      iconSize={8}
                      wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                    />
                    <Bar
                      dataKey="mine"
                      name="You"
                      fill="url(#habitYouGrad)"
                      maxBarSize={36}
                      radius={[8, 8, 2, 2]}
                    />
                    <Bar
                      dataKey="partner"
                      name={partnerLabel}
                      fill="url(#habitPartnerGrad)"
                      maxBarSize={36}
                      radius={[8, 8, 2, 2]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="py-8 text-center text-xs text-sw-muted">
                No trend data for this period yet.
              </p>
            )}
          </div>

          {/* Mood & Time of Day Progress Breakdowns */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rm-card border-pink-500/20 p-4">
              <h2 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-sw-text">
                <Sparkles className="h-4 w-4 text-pink-400" />
                By Mood
              </h2>
              {statistics?.byMood?.length ? (
                <div className="space-y-3">
                  {statistics.byMood.map((item) => {
                    const pct = Math.round((item.count / maxMoodCount) * 100);
                    return (
                      <div key={item.mood} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-sw-text">
                            {getMoodLabel(item.mood)}
                          </span>
                          <span className="font-semibold text-pink-400">{item.count}</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-sw-bg">
                          <div
                            style={{
                              width: `${pct}%`,
                              background: 'linear-gradient(90deg, #9333EA 0%, #EC4899 100%)',
                            }}
                            className="h-full rounded-full transition-all duration-300"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-sw-muted">No mood data yet.</p>
              )}
            </div>

            <div className="rm-card border-pink-500/20 p-4">
              <h2 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-sw-text">
                <Clock className="h-4 w-4 text-violet-400" />
                By Time of Day
              </h2>
              <div className="space-y-3">
                {(statistics?.byTimeOfDay || []).map((item) => {
                  const pct = Math.round((item.count / maxTimeCount) * 100);
                  return (
                    <div key={item.timeOfDay} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-sw-text">
                          {getTimeLabel(item.timeOfDay)}
                        </span>
                        <span className="font-semibold text-violet-300">{item.count}</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-sw-bg">
                        <div
                          style={{
                            width: `${pct}%`,
                            background: 'linear-gradient(90deg, #EC4899 0%, #F43F5E 100%)',
                          }}
                          className="h-full rounded-full transition-all duration-300"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
