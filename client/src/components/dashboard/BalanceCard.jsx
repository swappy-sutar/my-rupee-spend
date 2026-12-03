import { Plus, TrendingDown, TrendingUp } from 'lucide-react';
import { formatPaiseToINR } from '../../utils/formatCurrency';

export function BalanceCard({
  balancePaise = 0,
  deltaPaise = 0,
  deltaPercent = null,
  lastUpdatedText = 'Just now',
  onQuickAdd,
}) {
  const isPositiveDelta = deltaPaise <= 0; // lower spend vs last month is positive for savings

  return (
    <div
      className="relative overflow-hidden rounded-3xl p-5 text-white shadow-xl sm:p-6"
      style={{
        background: 'linear-gradient(135deg, #6D28D9 0%, #7C3AED 52%, #9333EA 100%)',
      }}
    >
      <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-12 left-8 h-32 w-32 rounded-full bg-purple-300/10 blur-xl" />

      <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-purple-100/90">
            Total Balance (Net Savings)
          </p>
          <p className="mt-1.5 text-3xl font-bold tracking-tight sm:text-4xl">
            {formatPaiseToINR(balancePaise)}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 font-medium backdrop-blur-sm">
              {isPositiveDelta ? (
                <TrendingDown className="h-3.5 w-3.5 text-emerald-300" />
              ) : (
                <TrendingUp className="h-3.5 w-3.5 text-amber-300" />
              )}
              <span>
                {deltaPaise >= 0 ? '+' : ''}
                {formatPaiseToINR(deltaPaise)} spend vs last month
                {deltaPercent !== null ? ` (${deltaPercent > 0 ? '+' : ''}${deltaPercent}%)` : ''}
              </span>
            </span>
            <span className="text-purple-100/80">Updated {lastUpdatedText}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onQuickAdd}
          className="inline-flex items-center gap-1.5 rounded-2xl bg-white px-4 py-2.5 text-xs font-semibold text-[#6D28D9] shadow-md transition hover:bg-purple-50 active:scale-95"
        >
          <Plus className="h-4 w-4" />
          <span>Quick Add Expense</span>
        </button>
      </div>
    </div>
  );
}
