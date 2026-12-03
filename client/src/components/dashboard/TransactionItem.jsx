import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { PAYMENT_METHOD_LABELS } from '../../constants/expenseConstants';
import { CategoryIcon } from '../../utils/categoryIcons';
import { formatUtcToTimezone } from '../../utils/dateUtils';
import { formatPaiseToINR } from '../../utils/formatCurrency';

export function TransactionItem({ transaction, timeZone = 'Asia/Kolkata', onClick }) {
  const isIncome = transaction.type === 'income';

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between gap-3 rounded-2xl border border-sw-border bg-sw-surface px-3.5 py-3 text-left transition hover:bg-sw-accentSubtle/40 active:scale-[0.99]"
    >
      <div className="flex items-center gap-3 min-w-0">
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
          style={{ backgroundColor: transaction.category?.color || '#6D28D9' }}
        >
          <CategoryIcon name={transaction.category?.icon || 'tag'} className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-sw-text first-letter:uppercase">{transaction.title}</p>
          <p className="truncate text-[11px] text-sw-muted">
            {transaction.category?.name || 'Other'} &bull;{' '}
            {PAYMENT_METHOD_LABELS[transaction.paymentMethod] || transaction.paymentMethod} &bull;{' '}
            {formatUtcToTimezone(transaction.expenseDate, timeZone)}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <span
          className={`flex h-5 w-5 items-center justify-center rounded-full ${
            isIncome
              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
              : 'bg-rose-500/10 text-rose-500'
          }`}
        >
          {isIncome ? <ArrowDownLeft className="h-3 w-3" /> : <ArrowUpRight className="h-3 w-3" />}
        </span>
        <span
          className={`text-sm font-bold ${
            isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-sw-text'
          }`}
        >
          {isIncome ? '+' : '-'}
          {formatPaiseToINR(transaction.amountPaise)}
        </span>
      </div>
    </button>
  );
}
