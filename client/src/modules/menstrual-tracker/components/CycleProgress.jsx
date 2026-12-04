import { CYCLE_PHASES_INFO } from '../constants/menstrualConstants';
import { CyclePhaseIndicator } from './CyclePhaseIndicator';

export function CycleProgress({ overview }) {
  const cycleDay = overview?.currentCycleDay;
  const avgLength = overview?.effectiveCycleLength || overview?.averageCycleLength;
  const phase = overview?.currentPhase;
  const hasEstimates = Boolean(overview?.predictedNextPeriodDate);

  const progressRatio =
    cycleDay && avgLength ? Math.min(1, Math.max(0.04, cycleDay / avgLength)) : 0;
  const circumference = 2 * Math.PI * 52;
  const strokeDashoffset = circumference * (1 - progressRatio);

  return (
    <div className="mc-card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold" style={{ color: 'var(--mc-text)' }}>
            Cycle Phase Progress
          </h2>
          <p className="text-xs" style={{ color: 'var(--mc-muted)' }}>
            {hasEstimates
              ? 'Phases outside menstruation are estimates from your personal cycle history.'
              : `Log at least ${overview?.minCyclesRequired ?? 2} completed cycles for personalized phase estimates.`}
          </p>
        </div>
        <CyclePhaseIndicator phase={phase} />
      </div>

      <div className="grid items-center gap-5 md:grid-cols-[160px_1fr]">
        <div className="mx-auto flex flex-col items-center justify-center">
          <div className="relative flex h-32 w-32 items-center justify-center">
            <svg viewBox="0 0 124 124" className="h-full w-full -rotate-90">
              <defs>
                <linearGradient id="mcRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FB7185" />
                  <stop offset="50%" stopColor="#F472B6" />
                  <stop offset="100%" stopColor="#8B5CF6" />
                </linearGradient>
              </defs>
              <circle
                cx="62"
                cy="62"
                r="52"
                fill="none"
                stroke="var(--mc-border)"
                strokeWidth="10"
              />
              {cycleDay && (
                <circle
                  cx="62"
                  cy="62"
                  r="52"
                  fill="none"
                  stroke="url(#mcRingGrad)"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={avgLength ? strokeDashoffset : circumference * 0.78}
                  className="transition-all duration-500"
                />
              )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[11px] font-medium" style={{ color: 'var(--mc-muted)' }}>
                Cycle Day
              </span>
              <span className="text-2xl font-bold" style={{ color: 'var(--mc-text)' }}>
                {cycleDay ?? '—'}
              </span>
              {avgLength && (
                <span className="text-[10px]" style={{ color: 'var(--mc-muted)' }}>
                  of ~{avgLength}d
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {CYCLE_PHASES_INFO.map((item) => {
            const isActive = phase?.key === item.key;
            return (
              <div
                key={item.key}
                className="rounded-xl border p-3 transition-all"
                style={{
                  borderColor: isActive ? item.color : 'var(--mc-border)',
                  backgroundColor: isActive ? 'var(--mc-lavender)' : 'transparent',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-xs font-semibold" style={{ color: 'var(--mc-text)' }}>
                      {item.title}
                    </span>
                  </div>
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                    style={{ backgroundColor: 'var(--mc-lavender)', color: 'var(--mc-muted)' }}
                  >
                    {item.badge}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed" style={{ color: 'var(--mc-muted)' }}>
                  {item.summary}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
