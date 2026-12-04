import { formatYmdDisplay, getRegularityLabel } from '../utils/cycleUtils';

export function CycleStatistics({ monthlyOverview }) {
  if (!monthlyOverview) return null;

  const stats = [
    {
      label: 'Period Days This Month',
      value: `${monthlyOverview.periodDaysThisMonth ?? 0} days`,
    },
    {
      label: 'Avg Period Duration',
      value: monthlyOverview.averageCycleDuration
        ? `${monthlyOverview.averageCycleDuration} days`
        : '—',
    },
    {
      label: 'Cycle Consistency',
      value: getRegularityLabel(monthlyOverview.regularityStatus),
      extra:
        typeof monthlyOverview.cycleVariationDays === 'number'
          ? `±${monthlyOverview.cycleVariationDays}d range`
          : null,
    },
    {
      label: 'Upcoming Estimate',
      value: monthlyOverview.upcomingPredictedPeriod
        ? formatYmdDisplay(monthlyOverview.upcomingPredictedPeriod)
        : 'Need more logs',
    },
  ];

  return (
    <div className="mc-card p-4 sm:p-5">
      <h2 className="mb-3 text-sm font-semibold sm:text-base" style={{ color: 'var(--mc-text)' }}>
        Monthly Overview
      </h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border p-3"
            style={{ borderColor: 'var(--mc-border)', backgroundColor: 'var(--mc-lavender)' }}
          >
            <p className="text-[11px] font-medium" style={{ color: 'var(--mc-muted)' }}>
              {item.label}
            </p>
            <p className="mt-1 text-sm font-bold sm:text-base" style={{ color: 'var(--mc-text)' }}>
              {item.value}
            </p>
            {item.extra && (
              <p className="mt-0.5 text-[10px]" style={{ color: 'var(--mc-primary)' }}>
                {item.extra}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
