import { Target } from 'lucide-react';
import { formatPaiseToINR } from '../../utils/formatCurrency';

export function BudgetCard({
  limitPaise = 0,
  spentPaise = 0,
  periodNote = '',
  onConfigure,
}) {
  const remainingPaise = limitPaise - spentPaise;
  const utilization = limitPaise > 0 ? Math.round((spentPaise * 1000) / limitPaise) / 10 : 0;
  const barWidth = Math.min(100, Math.max(0, utilization));
  const isOver = limitPaise > 0 && remainingPaise < 0;

  return (
    <div className="sw-card p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sw-accentSubtle text-sw-primary">
            <Target className="h-4 w-4" />
          </span>
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="text-sm font-semibold text-sw-text">Monthly Budget</h3>
              {periodNote && (
                <span className="rounded-full bg-sw-accentSubtle px-2 py-0.5 text-[10px] font-medium text-sw-primary">
                  {periodNote}
                </span>
              )}
            </div>
            <p className="text-[11px] text-sw-muted">
              {limitPaise > 0
                ? `${formatPaiseToINR(spentPaise)} spent of ${formatPaiseToINR(limitPaise)}`
                : 'Track monthly limits with alerts'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onConfigure}
          className="rounded-xl bg-sw-accentSubtle px-3 py-1.5 text-xs font-semibold text-sw-primary transition hover:opacity-85 active:scale-95"
        >
          {limitPaise > 0 ? 'Edit' : 'Set Budget'}
        </button>
      </div>

      {limitPaise > 0 ? (
        <div className="mt-4 space-y-2">
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-sw-accentSubtle">
            <div
              className="h-full rounded-full transition-all duration-500 ease-out"
              style={{
                width: `${barWidth}%`,
                background: isOver
                  ? '#EF4444'
                  : 'linear-gradient(90deg, #6D28D9 0%, #9333EA 100%)',
              }}
            />
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className={`font-semibold ${isOver ? 'text-rose-500' : 'text-sw-text'}`}>
              {isOver
                ? `Over by ${formatPaiseToINR(Math.abs(remainingPaise))}`
                : `${formatPaiseToINR(remainingPaise)} remaining`}
            </span>
            <span className="font-semibold text-sw-primary">{utilization}% used</span>
          </div>
        </div>
      ) : (
        <div className="mt-3 rounded-xl border border-dashed border-sw-border bg-sw-brandSoft/60 px-3 py-2 text-xs text-sw-muted">
          Set a monthly spending cap to track remaining budget and receive alerts at 80%.
        </div>
      )}
    </div>
  );
}
