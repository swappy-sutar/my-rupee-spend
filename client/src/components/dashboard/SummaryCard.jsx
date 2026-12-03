import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { formatPaiseToINR } from '../../utils/formatCurrency';

export function SummaryCard({ type = 'expense', label, amountPaise = 0, subtitle = '' }) {
  const isIncome = type === 'income';

  return (
    <div className="sw-card sw-card-hover p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-sw-muted">{label}</span>
        <span
          className={`flex h-7 w-7 items-center justify-center rounded-xl ${
            isIncome
              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
              : 'bg-sw-accentSubtle text-sw-primary'
          }`}
        >
          {isIncome ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
        </span>
      </div>

      <p
        className={`mt-2 text-lg font-bold tracking-tight sm:text-xl ${
          isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-sw-text'
        }`}
      >
        {formatPaiseToINR(amountPaise)}
      </p>
      {subtitle && <p className="mt-0.5 text-[11px] text-sw-muted">{subtitle}</p>}
    </div>
  );
}
