import { CalendarClock, CalendarDays, Droplets, HeartPulse, Sparkles } from 'lucide-react';
import { formatYmdDisplay } from '../utils/cycleUtils';
import { CyclePhaseIndicator } from './CyclePhaseIndicator';

export function CycleOverviewCard({ overview }) {
  const daysRemaining = overview?.daysUntilPredictedPeriod;
  let countdownText = 'Need 2+ completed cycles';
  if (overview?.hasSufficientPredictionData && typeof daysRemaining === 'number') {
    if (daysRemaining > 1) countdownText = `In ${daysRemaining} days (est.)`;
    else if (daysRemaining === 1) countdownText = 'Tomorrow (est.)';
    else if (daysRemaining === 0) countdownText = 'Expected today (est.)';
    else countdownText = `${Math.abs(daysRemaining)}d past estimate`;
  }

  const cards = [
    {
      label: 'Current Cycle Day',
      value: overview?.currentCycleDay ? `Day ${overview.currentCycleDay}` : '—',
      sub: overview?.hasOngoingPeriod ? 'Ongoing period' : 'Active cycle day',
      icon: HeartPulse,
      accent: '#FB7185',
    },
    {
      label: 'Last Period Start',
      value: formatYmdDisplay(overview?.lastPeriodStartDate),
      sub: overview?.lastPeriodEndDate
        ? `Ended ${formatYmdDisplay(overview.lastPeriodEndDate)}`
        : overview?.hasOngoingPeriod
        ? 'Currently ongoing'
        : 'No period logged yet',
      icon: Droplets,
      accent: '#F472B6',
    },
    {
      label: 'Predicted Next Period',
      value: overview?.predictedNextPeriodDate
        ? formatYmdDisplay(overview.predictedNextPeriodDate)
        : 'Pending history',
      sub: countdownText,
      icon: CalendarClock,
      accent: '#8B5CF6',
    },
    {
      label: 'Avg Cycle / Period',
      value: overview?.averageCycleLength ? `${overview.averageCycleLength}d` : '—',
      sub: overview?.averagePeriodDuration
        ? `Avg period: ${overview.averagePeriodDuration} days`
        : 'Complete periods for average',
      icon: CalendarDays,
      accent: '#A78BFA',
    },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4" style={{ color: 'var(--mc-pink)' }} />
          <h2 className="text-sm font-semibold sm:text-base" style={{ color: 'var(--mc-text)' }}>
            Current Cycle Overview
          </h2>
        </div>
        <CyclePhaseIndicator phase={overview?.currentPhase} />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="mc-card mc-card-hover p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <p className="text-xs font-medium" style={{ color: 'var(--mc-muted)' }}>
                    {card.label}
                  </p>
                  <p className="text-lg font-bold sm:text-xl" style={{ color: 'var(--mc-text)' }}>
                    {card.value}
                  </p>
                  <p className="text-[11px]" style={{ color: 'var(--mc-muted)' }}>
                    {card.sub}
                  </p>
                </div>
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                  style={{ backgroundColor: 'var(--mc-lavender)', color: card.accent }}
                >
                  <Icon className="h-4.5 w-4.5" />
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
