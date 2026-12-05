import { CalendarDays, TrendingDown, TrendingUp } from 'lucide-react';
import { formatUtcToTimezone } from '../../utils/dateUtils';
import { formatPaiseToINR } from '../../utils/formatCurrency';

export function MonthComparisonBanner({ comparison, timeZone = 'Asia/Kolkata' }) {
  if (!comparison) return null;

  const {
    currentMonthExpensePaise,
    previousMonthExpensePaise,
    expenseDeltaPaise,
    expenseDeltaPercent,
    monthlySavingsPaise,
    weeklyTotalExpensePaise,
    highestSpendingDays,
  } = comparison;

  const isHigherSpend = expenseDeltaPaise > 0;

  return (
    <div className="grid gap-3 lg:grid-cols-3">
      <div className="sw-card p-4">
        <div className="flex items-center justify-between text-xs font-medium text-sw-muted">
          <span>This Month vs Last Month</span>
          {isHigherSpend ? (
            <TrendingUp className="h-4 w-4 text-rose-500" />
          ) : (
            <TrendingDown className="h-4 w-4 text-emerald-500" />
          )}
        </div>
        <p className="mt-2 text-lg font-bold text-sw-text">
          {formatPaiseToINR(currentMonthExpensePaise)}{' '}
          <span className="text-xs font-normal text-sw-muted">
            vs {formatPaiseToINR(previousMonthExpensePaise)}
          </span>
        </p>
        <p className={`mt-1 text-xs font-medium ${isHigherSpend ? 'text-rose-500' : 'text-emerald-500'}`}>
          {expenseDeltaPaise >= 0 ? '+' : ''}
          {formatPaiseToINR(expenseDeltaPaise)}
          {expenseDeltaPercent !== null ? ` (${expenseDeltaPercent > 0 ? '+' : ''}${expenseDeltaPercent}%)` : ''}
        </p>
      </div>

      <div className="sw-card p-4">
        <p className="text-xs font-medium text-sw-muted">Weekly &amp; Monthly Snapshot</p>
        <div className="mt-2 space-y-1 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-sw-muted">This week total spend</span>
            <span className="font-semibold text-sw-text">
              {formatPaiseToINR(weeklyTotalExpensePaise)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sw-muted">This month savings</span>
            <span
              className={`font-semibold ${
                monthlySavingsPaise >= 0 ? 'text-emerald-500' : 'text-rose-500'
              }`}
            >
              {formatPaiseToINR(monthlySavingsPaise)}
            </span>
          </div>
        </div>
      </div>

      <div className="sw-card p-4">
        <div className="flex items-center justify-between text-xs font-medium text-sw-muted">
          <span>Highest Spending Days</span>
          <CalendarDays className="h-4 w-4 text-sw-primary" />
        </div>
        {highestSpendingDays?.length > 0 ? (
          <ul className="mt-2 space-y-1 text-xs">
            {highestSpendingDays.map((day) => (
              <li key={day.dateYmd} className="flex items-center justify-between">
                <span className="text-sw-muted">
                  {formatUtcToTimezone(`${day.dateYmd}T12:00:00.000Z`, timeZone)} ({day.count})
                </span>
                <span className="font-semibold text-sw-text">
                  {formatPaiseToINR(day.totalAmountPaise)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-xs text-sw-muted">No spending days recorded in period</p>
        )}
      </div>
    </div>
  );
}
