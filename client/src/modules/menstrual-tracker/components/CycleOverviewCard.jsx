import { CalendarClock, CalendarDays, Droplets, HeartPulse, ShieldCheck, Sparkles } from 'lucide-react';
import { formatYmdDisplay } from '../utils/cycleUtils';
import { CyclePhaseIndicator } from './CyclePhaseIndicator';

export function CycleOverviewCard({ overview }) {
  const hasAnyProjection = Boolean(overview?.predictedNextPeriodDate);
  const daysRemaining = overview?.daysUntilPredictedPeriod;
  let countdownText = 'Log a period to estimate';
  if (hasAnyProjection && typeof daysRemaining === 'number') {
    const modeSuffix =
      overview?.predictionMode === 'baseline_28'
        ? ' • ~28d baseline'
        : overview?.predictionMode === 'single_cycle_adjusted'
          ? ' • 1-cycle est.'
          : ' (est.)';
    if (daysRemaining > 1) countdownText = `In ${daysRemaining} days${modeSuffix}`;
    else if (daysRemaining === 1) countdownText = `Tomorrow${modeSuffix}`;
    else if (daysRemaining === 0) countdownText = `Expected today${modeSuffix}`;
    else countdownText = `${Math.abs(daysRemaining)}d past estimate`;
  }

  const cards = [
    {
      label: 'Current Cycle Day',
      value: overview?.currentCycleDay ? `Day ${overview.currentCycleDay}` : '—',
      sub: overview?.hasOngoingPeriod ? 'Ongoing period' : 'Day since period started',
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
      value: overview?.effectiveCycleLength
        ? `${overview.effectiveCycleLength}d${overview.predictionMode === 'baseline_28' ? ' (est.)' : ''}`
        : '—',
      sub: overview?.averagePeriodDuration
        ? `Avg bleeding: ${overview.averagePeriodDuration} days`
        : 'Complete periods for average',
      icon: CalendarDays,
      accent: '#A78BFA',
    },
  ];

  const hasEstimates = hasAnyProjection;
  const safePre = overview?.estimatedSafeWindows?.preOvulation;
  const safePost = overview?.estimatedSafeWindows?.postOvulation;
  const fertile = overview?.estimatedFertileWindow;
  const isSafeToday = Boolean(overview?.isTodayEstimatedSafeDay);
  const isFertileToday = overview?.currentPhase?.key === 'ovulation';
  const isPeriodToday = overview?.currentPhase?.key === 'menstrual';

  let todayWindowLabel = 'Log a period to see estimate';
  let todayWindowTone = { bg: 'var(--mc-lavender)', color: 'var(--mc-muted)' };
  if (isPeriodToday) {
    todayWindowLabel = 'Period Days';
    todayWindowTone = { bg: 'rgba(251, 113, 133, 0.16)', color: '#FB7185' };
  } else if (hasEstimates) {
    if (isFertileToday) {
      todayWindowLabel = 'High Fertility Days (Est.)';
      todayWindowTone = { bg: 'rgba(244, 114, 182, 0.18)', color: '#EC4899' };
    } else if (isSafeToday) {
      todayWindowLabel = 'Safer / Lower-Risk Day (Est.)';
      todayWindowTone = { bg: 'rgba(16, 185, 129, 0.16)', color: '#10B981' };
    } else {
      todayWindowLabel = 'In-Between Days (Est.)';
      todayWindowTone = { bg: 'var(--mc-lavender)', color: 'var(--mc-primary)' };
    }
  }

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

      <div className="mc-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className="flex h-8 w-8 items-center justify-center rounded-xl"
              style={{ backgroundColor: 'rgba(16, 185, 129, 0.14)', color: '#10B981' }}
            >
              <ShieldCheck className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-xs font-bold sm:text-sm" style={{ color: 'var(--mc-text)' }}>
                Safe &amp; Fertile Days (Estimate)
              </h3>
              <p className="text-[11px]" style={{ color: 'var(--mc-muted)' }}>
                Based on your past cycles — estimate only, not guaranteed birth control.
              </p>
            </div>
          </div>

          <span
            className="rounded-full px-3 py-1 text-[11px] font-semibold"
            style={{ backgroundColor: todayWindowTone.bg, color: todayWindowTone.color }}
          >
            Today: {todayWindowLabel}
          </span>
        </div>

        {hasEstimates ? (
          <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
            <div
              className="rounded-xl border p-3"
              style={{
                borderColor: 'rgba(16, 185, 129, 0.3)',
                backgroundColor: 'rgba(16, 185, 129, 0.08)',
              }}
            >
              <p className="text-[11px] font-semibold text-emerald-500">
                Before Ovulation — Lower Risk (Est.)
              </p>
              <p className="mt-1 text-xs font-bold sm:text-sm" style={{ color: 'var(--mc-text)' }}>
                {safePre
                  ? `${formatYmdDisplay(safePre.startDate)} – ${formatYmdDisplay(safePre.endDate)}`
                  : 'Short window / none'}
              </p>
              <p className="mt-1 text-[10px]" style={{ color: 'var(--mc-muted)' }}>
                Right after period ends, before egg release.
              </p>
            </div>

            <div
              className="rounded-xl border p-3"
              style={{
                borderColor: 'rgba(244, 114, 182, 0.35)',
                backgroundColor: 'rgba(244, 114, 182, 0.1)',
              }}
            >
              <p className="text-[11px] font-semibold" style={{ color: 'var(--mc-pink)' }}>
                Ovulation Days — High Chance (Est.)
              </p>
              <p className="mt-1 text-xs font-bold sm:text-sm" style={{ color: 'var(--mc-text)' }}>
                {fertile
                  ? `${formatYmdDisplay(fertile.startDate)} – ${formatYmdDisplay(fertile.endDate)}`
                  : '—'}
              </p>
              <p className="mt-1 text-[10px]" style={{ color: 'var(--mc-muted)' }}>
                Highest chance of pregnancy around these days.
              </p>
            </div>

            <div
              className="rounded-xl border p-3"
              style={{
                borderColor: 'rgba(16, 185, 129, 0.3)',
                backgroundColor: 'rgba(16, 185, 129, 0.08)',
              }}
            >
              <p className="text-[11px] font-semibold text-emerald-500">
                After Ovulation — Safer Days (Est.)
              </p>
              <p className="mt-1 text-xs font-bold sm:text-sm" style={{ color: 'var(--mc-text)' }}>
                {safePost
                  ? `${formatYmdDisplay(safePost.startDate)} – ${formatYmdDisplay(safePost.endDate)}`
                  : 'Short window / none'}
              </p>
              <p className="mt-1 text-[10px]" style={{ color: 'var(--mc-muted)' }}>
                After ovulation until your next period starts.
              </p>
            </div>
          </div>
        ) : (
          <p className="mt-2.5 text-xs" style={{ color: 'var(--mc-muted)' }}>
            Log at least {overview?.minCyclesRequired ?? 2} completed cycles (3+ period start dates)
            to see your estimated safer and high-fertility days.
          </p>
        )}
      </div>
    </div>
  );
}
