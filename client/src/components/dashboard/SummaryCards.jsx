import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarClock,
  Flame,
  PiggyBank,
  Target,
} from 'lucide-react';
import { CategoryIcon } from '../../utils/categoryIcons';
import { formatPaiseToINR } from '../../utils/formatCurrency';
import { Button } from '../ui/Button';
import { LoadingSkeleton } from '../ui/LoadingSkeleton';

export function SummaryCards({ metrics, isLoading, onEditBudget }) {
  if (isLoading || !metrics) {
    return <LoadingSkeleton variant="card" count={6} />;
  }

  const {
    totalIncomePaise,
    totalExpensePaise,
    netSavingsPaise,
    monthlyBudgetPaise,
    remainingBudgetPaise,
    avgDailySpendingPaise,
    highestCategory,
  } = metrics;

  const isSavingsPositive = netSavingsPaise >= 0;
  const isBudgetOver = remainingBudgetPaise !== null && remainingBudgetPaise < 0;

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {/* Total Income */}
      <div className="sw-card p-4">
        <div className="flex items-center justify-between text-xs font-medium text-sw-muted">
          <span>Total Income</span>
          <ArrowDownLeft className="h-4 w-4 text-emerald-500" />
        </div>
        <p className="mt-2 text-2xl font-bold text-emerald-500">
          {formatPaiseToINR(totalIncomePaise)}
        </p>
        <p className="mt-1 text-[11px] text-sw-muted">Selected period inflow</p>
      </div>

      {/* Total Expenses */}
      <div className="sw-card p-4">
        <div className="flex items-center justify-between text-xs font-medium text-sw-muted">
          <span>Total Expenses</span>
          <ArrowUpRight className="h-4 w-4 text-rose-500" />
        </div>
        <p className="mt-2 text-2xl font-bold text-sw-text">
          {formatPaiseToINR(totalExpensePaise)}
        </p>
        <p className="mt-1 text-[11px] text-sw-muted">Selected period outflow</p>
      </div>

      {/* Net Savings */}
      <div className="sw-card p-4">
        <div className="flex items-center justify-between text-xs font-medium text-sw-muted">
          <span>Net Savings</span>
          <PiggyBank className={`h-4 w-4 ${isSavingsPositive ? 'text-emerald-500' : 'text-rose-500'}`} />
        </div>
        <p
          className={`mt-2 text-2xl font-bold ${
            isSavingsPositive ? 'text-emerald-500' : 'text-rose-500'
          }`}
        >
          {formatPaiseToINR(netSavingsPaise)}
        </p>
        <p className="mt-1 text-[11px] text-sw-muted">Income minus expenses</p>
      </div>

      {/* Remaining Budget */}
      <div className="sw-card p-4">
        <div className="flex items-center justify-between text-xs font-medium text-sw-muted">
          <span>Remaining Monthly Budget</span>
          <Target className="h-4 w-4 text-sw-primary" />
        </div>
        {monthlyBudgetPaise > 0 ? (
          <>
            <p
              className={`mt-2 text-2xl font-bold ${
                isBudgetOver ? 'text-rose-500' : 'text-sw-text'
              }`}
            >
              {formatPaiseToINR(remainingBudgetPaise)}
            </p>
            <div className="mt-1 flex items-center justify-between text-[11px] text-sw-muted">
              <span>Cap: {formatPaiseToINR(monthlyBudgetPaise)}</span>
              <button
                type="button"
                onClick={onEditBudget}
                className="font-medium text-sw-primary underline-offset-2 hover:underline"
              >
                Edit
              </button>
            </div>
          </>
        ) : (
          <div className="mt-2">
            <p className="text-sm font-medium text-sw-muted">No monthly budget set</p>
            <Button size="sm" onClick={onEditBudget} className="mt-1.5">
              Set Budget
            </Button>
          </div>
        )}
      </div>

      {/* Average Daily Spending */}
      <div className="sw-card p-4">
        <div className="flex items-center justify-between text-xs font-medium text-sw-muted">
          <span>Average Daily Spending</span>
          <CalendarClock className="h-4 w-4 text-sw-primary" />
        </div>
        <p className="mt-2 text-2xl font-bold text-sw-text">
          {formatPaiseToINR(avgDailySpendingPaise)}
        </p>
        <p className="mt-1 text-[11px] text-sw-muted">Per day in selected range</p>
      </div>

      {/* Highest Spending Category */}
      <div className="sw-card p-4">
        <div className="flex items-center justify-between text-xs font-medium text-sw-muted">
          <span>Highest Spending Category</span>
          <Flame className="h-4 w-4 text-amber-500" />
        </div>
        {highestCategory ? (
          <>
            <div className="mt-2 flex items-center gap-2">
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white"
                style={{ backgroundColor: highestCategory.color || '#7C3AED' }}
              >
                <CategoryIcon name={highestCategory.icon} className="h-3.5 w-3.5" />
              </span>
              <span className="truncate text-base font-bold text-sw-text">
                {highestCategory.name}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-sw-muted">
              {formatPaiseToINR(highestCategory.totalAmountPaise)} ({highestCategory.percentage}% of spend)
            </p>
          </>
        ) : (
          <p className="mt-3 text-sm text-sw-muted">No expenses in period</p>
        )}
      </div>
    </div>
  );
}
