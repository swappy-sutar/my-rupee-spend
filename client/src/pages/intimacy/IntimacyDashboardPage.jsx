import { Calendar, Flame, Heart, Lock, Sparkles, Trophy } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { IntimacyStatsCard } from '../../components/intimacy/IntimacyStatsCard';
import { MemoryCard } from '../../components/intimacy/MemoryCard';
import { RomanceHeader } from '../../components/intimacy/RomanceHeader';
import { RomanticCalendar } from '../../components/intimacy/RomanticCalendar';
import { EmptyState } from '../../components/ui/EmptyState';
import { LoadingSkeleton } from '../../components/ui/LoadingSkeleton';
import { useAuthStore } from '../../store/useAuthStore';
import { useIntimacyStore } from '../../store/useIntimacyStore';
import { formatUtcToTimezone, toDateInputValue } from '../../utils/dateUtils';

export function IntimacyDashboardPage() {
  const userTimezone = useAuthStore((s) => s.user?.timezone || 'Asia/Kolkata');
  const {
    records,
    calendar,
    statistics,
    privacyPrefs,
    isLoadingRecords,
    error,
    fetchRecords,
    fetchCalendar,
    fetchStatistics,
    subscribeRealtime,
  } = useIntimacyStore();

  const now = useMemo(() => new Date(), []);
  const [calMonth, setCalMonth] = useState(now.getMonth() + 1);
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [selectedDate, setSelectedDate] = useState('');

  const loadDashboardData = useCallback(() => {
    fetchRecords({ page: 1, limit: 50 });
    fetchCalendar({ month: calMonth, year: calYear });
    fetchStatistics({ range: 'all', scope: 'all' });
  }, [fetchRecords, fetchCalendar, fetchStatistics, calMonth, calYear]);

  useEffect(() => {
    loadDashboardData();
    const unsub = subscribeRealtime(loadDashboardData);
    return () => unsub();
  }, [loadDashboardData, subscribeRealtime]);

  const handleStepMonth = (delta) => {
    const d = new Date(calYear, calMonth - 1 + delta, 1);
    setCalYear(d.getFullYear());
    setCalMonth(d.getMonth() + 1);
    setSelectedDate('');
  };

  const currentYear = now.getFullYear();
  const currentMonthKey = `${currentYear}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const totalRecords = statistics?.totalRecords ?? records.length;
  const thisMonthCount =
    statistics?.totalByMonth?.find((m) => m.month === currentMonthKey)?.count ?? 0;
  const thisYearCount =
    statistics?.totalByYear?.find((y) => y.year === currentYear)?.count ?? 0;
  const totalRounds = useMemo(
    () =>
      (statistics?.roundsDistribution || []).reduce((sum, item) => {
        const n = Number(item.rounds);
        return Number.isFinite(n) ? sum + n * item.count : sum;
      }, 0),
    [statistics]
  );
  const mostRoundsCount = statistics?.mostRoundsInOneDay?.count ?? 0;
  const mostRoundsDate = statistics?.mostRoundsInOneDay?.date
    ? formatUtcToTimezone(statistics.mostRoundsInOneDay.date, userTimezone)
    : 'Best single day';

  const selectedMonthTotal = useMemo(
    () => (calendar?.days || []).reduce((sum, d) => sum + (d.count || 0), 0),
    [calendar]
  );

  const recentRecords = useMemo(() => {
    if (!selectedDate) return records.slice(0, 5);
    return records.filter((r) => toDateInputValue(r.recordDate, userTimezone) === selectedDate);
  }, [records, selectedDate, userTimezone]);

  return (
    <div className="intimacy-romance-theme rm-shell space-y-5 rounded-3xl p-4 pb-24 sm:p-6 lg:pb-8">
      <RomanceHeader />

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-500">
          <span>{error}</span>
          <button
            type="button"
            onClick={loadDashboardData}
            className="shrink-0 font-semibold underline hover:opacity-80"
          >
            Retry
          </button>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <IntimacyStatsCard
          label="Total Moments"
          value={totalRecords}
          hint="Sealed memories"
          icon={Heart}
        />
        <IntimacyStatsCard
          label="This Month"
          value={thisMonthCount}
          hint="Current month"
          icon={Calendar}
        />
        <IntimacyStatsCard
          label="This Year"
          value={thisYearCount}
          hint={`${currentYear} total`}
          icon={Sparkles}
        />
        <IntimacyStatsCard
          label="Recorded Rounds"
          value={totalRounds}
          hint="Logged rounds"
          icon={Flame}
        />
        <IntimacyStatsCard
          label="Most in a Day"
          value={mostRoundsCount}
          hint={mostRoundsDate}
          icon={Trophy}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold" style={{ color: 'var(--rm-text)' }}>
              Monthly Moments
            </h2>
            <span
              className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
              style={{
                backgroundColor: 'rgba(244, 114, 182, 0.14)',
                color: 'var(--rm-pink)',
              }}
            >
              {selectedMonthTotal} moment{selectedMonthTotal === 1 ? '' : 's'}
            </span>
          </div>
          <RomanticCalendar
            month={calMonth}
            year={calYear}
            days={calendar?.days || []}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onPrevMonth={() => handleStepMonth(-1)}
            onNextMonth={() => handleStepMonth(1)}
          />
        </section>

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold" style={{ color: 'var(--rm-text)' }}>
              {selectedDate ? `Memories on ${selectedDate}` : 'Recent Memories'}
            </h2>
            <Link
              to="/intimacy/history"
              className="text-xs font-semibold hover:underline"
              style={{ color: 'var(--rm-pink)' }}
            >
              View All
            </Link>
          </div>

          {isLoadingRecords && records.length === 0 ? (
            <LoadingSkeleton count={3} />
          ) : recentRecords.length === 0 ? (
            <EmptyState
              icon={Lock}
              title={
                selectedDate
                  ? 'No memories on this date'
                  : 'Your midnight journal awaits'
              }
              description="Tap Add a Moment whenever you want to capture a private memory."
            />
          ) : (
            <div className="space-y-2.5">
              {recentRecords.map((record) => (
                <MemoryCard
                  key={record.id}
                  record={record}
                  timeZone={userTimezone}
                  hideDetailsInPreviews={privacyPrefs.hideDetailsInPreviews}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
