import { Calendar, Flame, Heart, Lock, Plus, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { IntimacyCalendar } from '../../components/intimacy/IntimacyCalendar';
import { IntimacyDashboardHeader } from '../../components/intimacy/IntimacyDashboardHeader';
import { IntimacyRecordCard } from '../../components/intimacy/IntimacyRecordCard';
import { IntimacySummaryCard } from '../../components/intimacy/IntimacySummaryCard';
import { EmptyState } from '../../components/ui/EmptyState';
import { LoadingSkeleton } from '../../components/ui/LoadingSkeleton';
import { useAuthStore } from '../../store/useAuthStore';
import { useIntimacyStore } from '../../store/useIntimacyStore';

export function IntimacyDashboardPage() {
  const userTimezone = useAuthStore((s) => s.user?.timezone || 'Asia/Kolkata');
  const {
    records,
    calendar,
    statistics,
    privacyPrefs,
    isLoadingRecords,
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
    fetchStatistics({ range: 'all' });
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

  const selectedMonthTotal = useMemo(
    () => (calendar?.days || []).reduce((sum, d) => sum + (d.count || 0), 0),
    [calendar]
  );

  const recentRecords = useMemo(() => {
    if (!selectedDate) return records.slice(0, 5);
    return records.filter((r) => {
      const ymd = new Date(r.recordDate).toISOString().slice(0, 10);
      return ymd === selectedDate;
    });
  }, [records, selectedDate]);

  return (
    <div className="space-y-5 pb-20 lg:pb-6">
      <IntimacyDashboardHeader />

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <IntimacySummaryCard
          label="Total Records"
          value={totalRecords}
          hint="Authorized entries"
          icon={Heart}
        />
        <IntimacySummaryCard
          label="This Month"
          value={thisMonthCount}
          hint="Current month"
          icon={Calendar}
        />
        <IntimacySummaryCard
          label="This Year"
          value={thisYearCount}
          hint={`${currentYear} total`}
          icon={Sparkles}
        />
        <IntimacySummaryCard
          label="Recorded Rounds"
          value={totalRounds}
          hint="Across logged entries"
          icon={Flame}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        {/* Monthly Overview */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-sw-text">Monthly Overview</h2>
            <span className="rounded-full bg-sw-accentSubtle px-2.5 py-0.5 text-[11px] font-semibold text-sw-primary">
              {selectedMonthTotal} entr{selectedMonthTotal === 1 ? 'y' : 'ies'}
            </span>
          </div>
          <IntimacyCalendar
            month={calMonth}
            year={calYear}
            days={calendar?.days || []}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onPrevMonth={() => handleStepMonth(-1)}
            onNextMonth={() => handleStepMonth(1)}
          />
        </section>

        {/* Recent Records */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-sw-text">
              {selectedDate ? `Records on ${selectedDate}` : 'Recent Records'}
            </h2>
            <Link
              to="/intimacy/history"
              className="text-xs font-semibold text-sw-primary hover:underline"
            >
              View All
            </Link>
          </div>

          {isLoadingRecords && records.length === 0 ? (
            <LoadingSkeleton count={3} />
          ) : recentRecords.length === 0 ? (
            <EmptyState
              icon={Lock}
              title={selectedDate ? 'No records on this date' : 'Your private journal is empty'}
              description="Add a record whenever you choose. Only you control what is saved or shared."
            />
          ) : (
            <div className="space-y-2.5">
              {recentRecords.map((record) => (
                <IntimacyRecordCard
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

      {/* Mobile Floating Add Record Button */}
      <Link
        to="/intimacy/new"
        aria-label="Add intimacy record"
        style={{ background: 'linear-gradient(135deg, #6D28D9 0%, #9333EA 100%)' }}
        className="fixed bottom-20 right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full text-white shadow-lg shadow-purple-700/30 transition hover:scale-105 active:scale-95 lg:hidden"
      >
        <Plus className="h-6 w-6" />
      </Link>
    </div>
  );
}
