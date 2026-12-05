import { BarChart3, Calendar, Flame, Heart, SlidersHorizontal } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { IntimacyStatsCard } from '../../components/intimacy/IntimacyStatsCard';
import { MonthlyStatistics } from '../../components/intimacy/MonthlyStatistics';
import { RomanceHeader } from '../../components/intimacy/RomanceHeader';
import { DateRangePicker } from '../../components/ui/DateRangePicker';
import { EmptyState } from '../../components/ui/EmptyState';
import { LoadingSkeleton } from '../../components/ui/LoadingSkeleton';
import { useIntimacyStore } from '../../store/useIntimacyStore';

const RANGES = [
  { value: 'this_month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
  { value: 'last_3_months', label: 'Last 3 Months' },
  { value: 'this_year', label: 'This Year' },
  { value: 'all', label: 'All Time' },
  { value: 'custom', label: 'Custom' },
];

export function IntimacyStatisticsPage() {
  const { statistics, isLoadingStats, fetchStatistics } = useIntimacyStore();
  const [range, setRange] = useState('this_year');
  const [scope, setScope] = useState('own');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    if (range !== 'custom') {
      fetchStatistics({ range, scope });
    }
  }, [range, scope, fetchStatistics]);

  const handleApplyCustom = (e) => {
    e.preventDefault();
    if (customStart && customEnd && customStart <= customEnd) {
      fetchStatistics({ range: 'custom', scope, startDate: customStart, endDate: customEnd });
    }
  };

  const totalRounds = useMemo(
    () =>
      (statistics?.roundsDistribution || []).reduce((sum, item) => {
        const n = Number(item.rounds);
        return Number.isFinite(n) ? sum + n * item.count : sum;
      }, 0),
    [statistics]
  );

  return (
    <div className="intimacy-romance-theme rm-shell space-y-5 rounded-3xl p-4 pb-24 sm:p-6 lg:pb-10">
      <RomanceHeader
        title="Romantic Insights"
        subtitle="Private trends and distributions from your authorized moments"
      />

      {/* Range & Scope Filter Toggle */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div
            className="inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium"
            style={{
              backgroundColor: 'var(--rm-card)',
              borderColor: 'var(--rm-border)',
              color: 'var(--rm-text)',
            }}
          >
            <span>{RANGES.find((r) => r.value === range)?.label || 'This Year'}</span>
            <span style={{ color: 'var(--rm-muted)' }}>&bull;</span>
            <span style={{ color: 'var(--rm-pink)' }}>
              {scope === 'own' ? 'My Records' : 'Include Shared'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((prev) => !prev)}
            aria-label="Toggle insight filters"
            aria-expanded={showFilters}
            className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition ${
              showFilters
                ? 'border-pink-500/60 bg-pink-500/15 text-pink-300'
                : 'border-sw-border bg-sw-surface text-sw-muted hover:text-sw-text'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Filters</span>
          </button>
        </div>

        {showFilters && (
          <div className="rm-card space-y-3 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                {RANGES.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setRange(opt.value)}
                    style={
                      range === opt.value
                        ? {
                            background: 'linear-gradient(135deg, #701D43 0%, #DB2777 100%)',
                            color: '#ffffff',
                          }
                        : { borderColor: 'var(--rm-border)', color: 'var(--rm-muted)' }
                    }
                    className="rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div
                className="inline-flex rounded-xl border p-0.5"
                style={{ borderColor: 'var(--rm-border)' }}
              >
                {[
                  { value: 'own', label: 'My Records' },
                  { value: 'all', label: 'Include Shared' },
                ].map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => setScope(s.value)}
                    style={
                      scope === s.value
                        ? {
                            backgroundColor: 'rgba(244, 114, 182, 0.2)',
                            color: 'var(--rm-pink)',
                          }
                        : { color: 'var(--rm-muted)' }
                    }
                    className="rounded-lg px-2.5 py-1 text-[11px] font-semibold transition"
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {range === 'custom' && (
              <form onSubmit={handleApplyCustom} className="flex flex-wrap items-center gap-2 pt-1">
                <DateRangePicker
                  startDate={customStart}
                  endDate={customEnd}
                  onChangeStart={setCustomStart}
                  onChangeEnd={setCustomEnd}
                />
                <button type="submit" className="rm-cta px-3.5 py-2 text-xs">
                  Apply
                </button>
              </form>
            )}
          </div>
        )}
      </div>

      {isLoadingStats ? (
        <LoadingSkeleton count={4} />
      ) : !statistics || statistics.totalRecords === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="No insights yet"
          description="Capture a few moments to see your monthly trends and mood patterns."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <IntimacyStatsCard
              label="Total Moments"
              value={statistics.totalRecords}
              icon={Heart}
            />
            <IntimacyStatsCard
              label="Average / Month"
              value={statistics.averagePerMonth}
              icon={Calendar}
            />
            <IntimacyStatsCard
              label="Total Recorded Rounds"
              value={totalRounds}
              icon={Flame}
            />
          </div>

          <MonthlyStatistics statistics={statistics} />
        </>
      )}
    </div>
  );
}
