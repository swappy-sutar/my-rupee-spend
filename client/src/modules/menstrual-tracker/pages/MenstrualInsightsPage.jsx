import { LoadingSkeleton } from '../../../components/ui/LoadingSkeleton';
import { CycleInsights } from '../components/CycleInsights';
import { MenstrualHeader } from '../components/MenstrualHeader';
import { useMenstrualInsightsData } from '../hooks/useMenstrualData';

export function MenstrualInsightsPage() {
  const { insights, isLoading, error, refresh } = useMenstrualInsightsData();

  return (
    <div className="menstrual-theme mc-shell space-y-5 rounded-3xl p-4 pb-24 sm:p-6 lg:pb-8">
      <MenstrualHeader
        title="Cycle Insights"
        subtitle="Personal cycle patterns, symptom trends, and educational phase guidance."
      />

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

      {isLoading && !insights ? (
        <LoadingSkeleton count={4} />
      ) : (
        <CycleInsights insights={insights} />
      )}
    </div>
  );
}
