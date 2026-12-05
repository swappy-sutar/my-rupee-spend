import { useEffect, useState } from 'react';
import { DashboardCharts } from '../components/dashboard/DashboardCharts';
import { MonthComparisonBanner } from '../components/dashboard/MonthComparisonBanner';
import { DateRangePicker } from '../components/ui/DateRangePicker';
import { useAuthStore } from '../store/useAuthStore';
import { useDashboardStore } from '../store/useDashboardStore';
import { formatPaiseToINR } from '../utils/formatCurrency';

const PERIODS = [
  { value: 'today', label: 'Today' },
  { value: 'this_week', label: 'This Week' },
  { value: 'this_month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
  { value: 'this_year', label: 'This Year' },
  { value: 'custom', label: 'Custom' },
];

export function ReportsPage() {
  const userTimezone = useAuthStore((state) => state.user?.timezone || 'Asia/Kolkata');
  const {
    period,
    startDate,
    endDate,
    dashboard,
    isLoading,
    error,
    setPeriod,
    setCustomRange,
    fetchDashboard,
  } = useDashboardStore();

  const [customStart, setCustomStart] = useState(startDate);
  const [customEnd, setCustomEnd] = useState(endDate);
  const [dateError, setDateError] = useState('');

  useEffect(() => {
    setCustomStart(startDate);
    setCustomEnd(endDate);
  }, [startDate, endDate]);

  useEffect(() => {
    fetchDashboard();
  }, [period, startDate, endDate, fetchDashboard]);

  const handleApply = (e) => {
    e.preventDefault();
    setDateError('');
    if (!customStart || !customEnd) {
      setDateError('Select both start and end dates.');
      return;
    }
    if (customStart > customEnd) {
      setDateError('Start date cannot be after end date.');
      return;
    }
    setCustomRange(customStart, customEnd);
  };

  const metrics = dashboard?.metrics;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-sw-text">Financial Reports</h2>
        <p className="text-xs text-sw-muted">
          Trends, category breakdowns, and month-over-month analytics ({userTimezone})
        </p>
      </div>

      <div className="sw-card space-y-3 p-3.5">
        <div className="flex flex-wrap gap-2">
          {PERIODS.map((opt) => {
            const active = period === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setDateError('');
                  setPeriod(opt.value);
                }}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold active:scale-95 ${
                  active ? 'sw-pill-active' : 'sw-pill'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {period === 'custom' && (
          <form onSubmit={handleApply} className="space-y-2 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <DateRangePicker
                startDate={customStart}
                endDate={customEnd}
                onChangeStart={setCustomStart}
                onChangeEnd={setCustomEnd}
              />
              <button type="submit" className="sw-btn-primary px-3.5 py-1.5 text-xs">
                Apply
              </button>
            </div>
            {dateError && <p className="text-xs text-rose-500">{dateError}</p>}
          </form>
        )}
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-500">
          <span>{error}</span>
          <button
            type="button"
            onClick={fetchDashboard}
            className="shrink-0 font-semibold underline hover:opacity-80"
          >
            Retry
          </button>
        </div>
      )}

      {metrics && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="sw-card p-3.5">
            <p className="text-[11px] font-medium text-sw-muted">Period Income</p>
            <p className="mt-1 text-base font-bold tabular-nums text-emerald-500 sm:text-lg">
              {formatPaiseToINR(metrics.totalIncomePaise || 0)}
            </p>
          </div>
          <div className="sw-card p-3.5">
            <p className="text-[11px] font-medium text-sw-muted">Period Expenses</p>
            <p className="mt-1 text-base font-bold tabular-nums text-rose-500 sm:text-lg">
              {formatPaiseToINR(metrics.totalExpensePaise || 0)}
            </p>
          </div>
          <div className="sw-card p-3.5">
            <p className="text-[11px] font-medium text-sw-muted">Net Savings</p>
            <p
              className={`mt-1 text-base font-bold tabular-nums sm:text-lg ${
                (metrics.netSavingsPaise || 0) >= 0 ? 'text-emerald-500' : 'text-rose-500'
              }`}
            >
              {formatPaiseToINR(metrics.netSavingsPaise || 0)}
            </p>
          </div>
          <div className="sw-card p-3.5">
            <p className="text-[11px] font-medium text-sw-muted">Avg Daily Spend</p>
            <p className="mt-1 text-base font-bold tabular-nums text-sw-text sm:text-lg">
              {formatPaiseToINR(metrics.avgDailySpendingPaise || 0)}
            </p>
          </div>
        </div>
      )}

      <MonthComparisonBanner comparison={dashboard?.comparison} timeZone={userTimezone} />
      <DashboardCharts charts={dashboard?.charts} isLoading={isLoading} />
    </div>
  );
}
