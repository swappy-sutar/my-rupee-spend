import { ArrowLeftRight, CalendarCheck2, CalendarDays, Sparkles } from 'lucide-react';
import { getRegularityLabel } from '../utils/cycleUtils';

export function CycleStatistics({ monthlyOverview, statistics = null }) {
  if (!monthlyOverview && !statistics) return null;

  const stats = [
    {
      label: 'Period Days This Month',
      value: `${monthlyOverview?.periodDaysThisMonth ?? 0} days`,
      extra: 'Current month total',
      icon: CalendarDays,
      accent: '#FB7185',
    },
    {
      label: 'Shortest / Longest Cycle',
      value:
        statistics?.shortestCycle && statistics?.longestCycle
          ? `${statistics.shortestCycle}d / ${statistics.longestCycle}d`
          : '—',
      extra: statistics?.shortestCycle ? 'Observed span' : 'Needs 2+ periods',
      icon: ArrowLeftRight,
      accent: '#A78BFA',
    },
    {
      label: 'Recorded Periods',
      value: `${statistics?.recordedCycles ?? 0}`,
      extra: `${statistics?.completedCycles ?? 0} completed intervals`,
      icon: CalendarCheck2,
      accent: '#F472B6',
    },
    {
      label: 'Cycle Consistency',
      value: getRegularityLabel(
        statistics?.regularityStatus || monthlyOverview?.regularityStatus
      ),
      extra:
        typeof (statistics?.cycleVariationDays ?? monthlyOverview?.cycleVariationDays) === 'number'
          ? `Variation: ±${statistics?.cycleVariationDays ?? monthlyOverview?.cycleVariationDays}d`
          : 'Need 2+ completed cycles',
      icon: Sparkles,
      accent: '#8B5CF6',
    },
  ];

  return (
    <div className="mc-card p-4 sm:p-5">
      <h2 className="mb-3 text-sm font-semibold sm:text-base" style={{ color: 'var(--mc-text)' }}>
        Cycle Statistics &amp; Monthly Summary
      </h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="rounded-xl border p-3.5"
              style={{ borderColor: 'var(--mc-border)', backgroundColor: 'var(--mc-lavender)' }}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-[11px] font-medium" style={{ color: 'var(--mc-muted)' }}>
                  {item.label}
                </p>
                <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: item.accent }} />
              </div>
              <p className="mt-1 text-sm font-bold sm:text-base" style={{ color: 'var(--mc-text)' }}>
                {item.value}
              </p>
              {item.extra && (
                <p className="mt-0.5 text-[10px]" style={{ color: item.accent }}>
                  {item.extra}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
