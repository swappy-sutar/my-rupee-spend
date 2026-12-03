import { useEffect, useState } from 'react';
import { DashboardCharts } from '../components/dashboard/DashboardCharts';
import { MonthComparisonBanner } from '../components/dashboard/MonthComparisonBanner';
import { DateRangePicker } from '../components/ui/DateRangePicker';
import { useAuthStore } from '../store/useAuthStore';
import { useDashboardStore } from '../store/useDashboardStore';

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
  const { period, startDate, endDate, dashboard, isLoading, setPeriod, setCustomRange, fetchDashboard } =
    useDashboardStore();

  const [customStart, setCustomStart] = useState(startDate);
  const [customEnd, setCustomEnd] = useState(endDate);

  useEffect(() => {
    fetchDashboard();
  }, [period, startDate, endDate, fetchDashboard]);

  const handleApply = (e) => {
    e.preventDefault();
    if (customStart && customEnd && customStart <= customEnd) {
      setCustomRange(customStart, customEnd);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-sw-text">Financial Reports</h2>
        <p className="text-xs text-sw-muted">
          Trends, category breakdowns, and month-over-month analytics ({userTimezone})
        </p>
      </div>

      <div className="sw-card p-3.5 space-y-3">
        <div className="flex flex-wrap gap-2">
          {PERIODS.map((opt) => {
            const active = period === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setPeriod(opt.value)}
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
          <form onSubmit={handleApply} className="flex flex-wrap items-center gap-2 pt-1">
            <DateRangePicker
              startDate={customStart}
              endDate={customEnd}
              onChangeStart={setCustomStart}
              onChangeEnd={setCustomEnd}
            />
            <button type="submit" className="sw-btn-primary px-3.5 py-1.5 text-xs">
              Apply
            </button>
          </form>
        )}
      </div>

      <MonthComparisonBanner comparison={dashboard?.comparison} timeZone={userTimezone} />
      <DashboardCharts charts={dashboard?.charts} isLoading={isLoading} />
    </div>
  );
}
