import { BarChart3, Calendar, Flame, Heart } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { IntimacyDashboardHeader } from '../../components/intimacy/IntimacyDashboardHeader';
import { IntimacySummaryCard } from '../../components/intimacy/IntimacySummaryCard';
import { MonthlyStatistics } from '../../components/intimacy/MonthlyStatistics';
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
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  useEffect(() => {
    if (range !== 'custom') {
      fetchStatistics({ range });
    }
  }, [range, fetchStatistics]);

  const handleApplyCustom = (e) => {
    e.preventDefault();
    if (customStart && customEnd && customStart <= customEnd) {
      fetchStatistics({ range: 'custom', startDate: customStart, endDate: customEnd });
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
    <div className="space-y-5 pb-16">
      <IntimacyDashboardHeader
        title="Statistics"
        subtitle="Authorized activity summaries without health or risk inferences"
      />

      {/* Range Filter */}
      <div className="sw-card space-y-3 p-3.5">
        <div className="flex flex-wrap gap-2">
          {RANGES.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setRange(opt.value)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                range === opt.value ? 'sw-pill-active' : 'sw-pill'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {range === 'custom' && (
          <form onSubmit={handleApplyCustom} className="flex flex-wrap items-center gap-2 pt-1">
            <DateRangePicker
              startDate={customStart}
              endDate={customEnd}
              onChangeStart={setCustomStart}
              onChangeEnd={setCustomEnd}
            />
            <button type="submit" className="sw-btn-primary px-3.5 py-2 text-xs">
              Apply
            </button>
          </form>
        )}
      </div>

      {isLoadingStats ? (
        <LoadingSkeleton count={4} />
      ) : !statistics || statistics.totalRecords === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="No statistics available yet"
          description="Record entries in your journal to view monthly and yearly distributions."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <IntimacySummaryCard
              label="Total Records"
              value={statistics.totalRecords}
              icon={Heart}
            />
            <IntimacySummaryCard
              label="Average / Month"
              value={statistics.averagePerMonth}
              icon={Calendar}
            />
            <IntimacySummaryCard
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
