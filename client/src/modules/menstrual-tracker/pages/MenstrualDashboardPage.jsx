import { LoadingSkeleton } from '../../../components/ui/LoadingSkeleton';
import { MenstrualDashboard } from '../components/MenstrualDashboard';
import { MenstrualHeader } from '../components/MenstrualHeader';
import { useMenstrualDashboardData } from '../hooks/useMenstrualData';

export function MenstrualDashboardPage() {
  const { dashboard, insights, isLoading, error, refresh } = useMenstrualDashboardData();

  return (
    <div className="menstrual-theme mc-shell space-y-5 rounded-3xl p-4 pb-24 sm:p-6 lg:pb-8">
      <MenstrualHeader />

      {error && (
        <div className="mc-card flex flex-wrap items-center justify-between gap-2 border-rose-500/35 p-4 text-xs text-rose-500">
          <span>{error}</span>
          <button
            type="button"
            onClick={refresh}
            className="rounded-lg border border-rose-500/30 px-3 py-1 font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {isLoading && !dashboard ? (
        <LoadingSkeleton count={4} />
      ) : (
        <MenstrualDashboard dashboard={dashboard} insights={insights} />
      )}
    </div>
  );
}
