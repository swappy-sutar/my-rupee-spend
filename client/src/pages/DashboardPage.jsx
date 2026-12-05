import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  Calendar,
  ChevronLeft,
  ChevronRight,
  HandCoins,
  Receipt,
  Send,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BalanceCard } from '../components/dashboard/BalanceCard';
import { BudgetCard } from '../components/dashboard/BudgetCard';
import { BudgetGoalModal } from '../components/dashboard/BudgetGoalModal';
import { CategoryCard } from '../components/dashboard/CategoryCard';
import { QuickIncomeModal } from '../components/dashboard/QuickIncomeModal';
import { SpendingChart } from '../components/dashboard/SpendingChart';
import { SummaryCard } from '../components/dashboard/SummaryCard';
import { TransactionItem } from '../components/dashboard/TransactionItem';
import { ExpenseFormModal } from '../components/expenses/ExpenseFormModal';
import { SendMoneyModal } from '../components/partnerMoney/SendMoneyModal';
import { EmptyState } from '../components/ui/EmptyState';
import { LoadingSkeleton } from '../components/ui/LoadingSkeleton';
import { Select } from '../components/ui/Select';
import { listExpenses } from '../services/expenseService';
import { useAuthStore } from '../store/useAuthStore';
import { useDashboardStore } from '../store/useDashboardStore';
import { useExpenseStore } from '../store/useExpenseStore';
import { usePartnerMoneyStore } from '../store/usePartnerMoneyStore';
import { useToastStore } from '../store/useToastStore';
import { formatPaiseToINR } from '../utils/formatCurrency';

const MONTH_OPTIONS = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' },
];

function getCurrentMonthYear(timeZone) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(new Date());
  const year = Number(parts.find((p) => p.type === 'year')?.value || new Date().getFullYear());
  const month = Number(parts.find((p) => p.type === 'month')?.value || new Date().getMonth() + 1);
  return { year, month };
}

function getMonthDateRange(year, month) {
  const mm = String(month).padStart(2, '0');
  const lastDay = new Date(year, month, 0).getDate();
  return {
    startDate: `${year}-${mm}-01`,
    endDate: `${year}-${mm}-${String(lastDay).padStart(2, '0')}`,
  };
}

export function DashboardPage() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const userTimezone = user?.timezone || 'Asia/Kolkata';

  const { dashboard, period, isLoading, error, setPeriod, setCustomRange, fetchDashboard } =
    useDashboardStore();
  const { expenses, fetchExpenses, fetchCategories } = useExpenseStore();
  const {
    summary: partnerSummary,
    transfers: partnerTransfers,
    fetchDashboard: fetchPartnerMoneyDashboard,
    subscribeRealtime: subscribePartnerMoney,
  } = usePartnerMoneyStore();
  const addToast = useToastStore((state) => state.addToast);

  const currentPeriod = useMemo(() => getCurrentMonthYear(userTimezone), [userTimezone]);
  const [selectedYear, setSelectedYear] = useState(currentPeriod.year);
  const [selectedMonth, setSelectedMonth] = useState(currentPeriod.month);
  const [monthTransactions, setMonthTransactions] = useState(null);
  const [showPeriodPicker, setShowPeriodPicker] = useState(false);

  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [showIncomeModal, setShowIncomeModal] = useState(false);
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [showSendMoneyModal, setShowSendMoneyModal] = useState(false);

  const isCurrentMonth =
    selectedYear === currentPeriod.year && selectedMonth === currentPeriod.month;

  const yearOptions = useMemo(() => {
    const years = [];
    for (let y = currentPeriod.year - 3; y <= currentPeriod.year + 1; y += 1) {
      years.push({ value: y, label: String(y) });
    }
    return years;
  }, [currentPeriod.year]);

  const loadSelectedPeriod = useCallback(
    async (year, month) => {
      const isCurr = year === currentPeriod.year && month === currentPeriod.month;
      if (isCurr) {
        setPeriod('this_month');
        setMonthTransactions(null);
        await Promise.all([fetchDashboard(), fetchExpenses()]);
      } else {
        const { startDate, endDate } = getMonthDateRange(year, month);
        setCustomRange(startDate, endDate);
        await Promise.all([
          fetchDashboard(),
          listExpenses({ startDate, endDate, limit: 5, page: 1 })
            .then((res) => setMonthTransactions(res.data || []))
            .catch(() => setMonthTransactions([])),
        ]);
      }
    },
    [currentPeriod.year, currentPeriod.month, setPeriod, setCustomRange, fetchDashboard, fetchExpenses],
  );

  useEffect(() => {
    fetchCategories();
    fetchPartnerMoneyDashboard({ limit: 3 }).catch(() => {});
    const unsubscribePartnerMoney = subscribePartnerMoney();
    return () => unsubscribePartnerMoney();
  }, [fetchCategories, fetchPartnerMoneyDashboard, subscribePartnerMoney]);

  useEffect(() => {
    loadSelectedPeriod(selectedYear, selectedMonth);
  }, [selectedYear, selectedMonth, loadSelectedPeriod]);

  const handleStepMonth = (delta) => {
    const d = new Date(selectedYear, selectedMonth - 1 + delta, 1);
    setSelectedYear(d.getFullYear());
    setSelectedMonth(d.getMonth() + 1);
  };

  const handleSelectThisYear = async () => {
    setPeriod('this_year');
    const yearStart = `${currentPeriod.year}-01-01`;
    const yearEnd = `${currentPeriod.year}-12-31`;
    await Promise.all([
      fetchDashboard(),
      listExpenses({ startDate: yearStart, endDate: yearEnd, limit: 5, page: 1 })
        .then((res) => setMonthTransactions(res.data || []))
        .catch(() => setMonthTransactions([])),
    ]);
  };

  const selectedMonthLabel =
    period === 'this_year'
      ? `${currentPeriod.year}`
      : `${MONTH_OPTIONS[selectedMonth - 1]?.label || ''} ${selectedYear}`;
  const metrics = dashboard?.metrics;
  const comparison = dashboard?.comparison;
  const charts = dashboard?.charts;
  const recentTransactions =
    isCurrentMonth && period !== 'this_year' ? expenses.slice(0, 5) : monthTransactions || [];
  const recentPartnerTransfers = partnerTransfers.slice(0, 3);
  const topCategories = (charts?.categoryBreakdown || []).slice(0, 6);

  return (
    <div className="space-y-5">
      {/* Quick Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex w-full items-center justify-between gap-2 sm:w-auto">
          <div>
            <h2 className="text-lg font-bold text-sw-text sm:text-xl">
              Hello, {user?.name?.split(' ')[0] || 'there'}
            </h2>
            <p className="text-xs text-sw-muted">Here is your financial overview</p>
          </div>
          <button
            type="button"
            onClick={() => setShowPeriodPicker((prev) => !prev)}
            aria-label="Toggle month and year selector"
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition sm:hidden ${
              showPeriodPicker || !isCurrentMonth
                ? 'border-sw-primary bg-sw-accentSubtle text-sw-primary'
                : 'border-sw-border bg-sw-surface text-sw-muted hover:border-sw-primary/50 hover:text-sw-text'
            }`}
          >
            <Calendar className="h-3.5 w-3.5 text-sw-primary" />
            <span>
              {MONTH_OPTIONS[selectedMonth - 1]?.label.slice(0, 3)} {selectedYear}
            </span>
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPeriodPicker((prev) => !prev)}
            aria-label="Toggle month and year selector"
            className={`hidden items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition sm:inline-flex ${
              showPeriodPicker || !isCurrentMonth
                ? 'border-sw-primary bg-sw-accentSubtle text-sw-primary'
                : 'border-sw-border bg-sw-surface text-sw-muted hover:border-sw-primary/50 hover:text-sw-text'
            }`}
          >
            <Calendar className="h-3.5 w-3.5 text-sw-primary" />
            <span>
              {MONTH_OPTIONS[selectedMonth - 1]?.label.slice(0, 3)} {selectedYear}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setShowSendMoneyModal(true)}
            className="sw-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs"
          >
            <HandCoins className="h-3.5 w-3.5 text-sw-primary" />
            <span>Partner Money</span>
          </button>
          <button
            type="button"
            onClick={() => setShowIncomeModal(true)}
            className="sw-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs"
          >
            <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-500" />
            <span>Add Income</span>
          </button>
          <Link
            to="/reports"
            className="sw-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs"
          >
            <BarChart3 className="h-3.5 w-3.5 text-sw-primary" />
            <span>Reports</span>
          </Link>
        </div>
      </div>

      {/* Month & Year Record Selector */}
      {showPeriodPicker && (
        <div className="sw-card space-y-2.5 p-2.5 sm:px-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="hidden text-xs font-medium text-sw-muted sm:inline">Records for</span>

            <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:flex-initial">
              <button
                type="button"
                onClick={() => handleStepMonth(-1)}
                aria-label="Previous month"
                className="flex h-9 w-8 shrink-0 items-center justify-center rounded-xl border border-sw-border bg-sw-bg text-sw-muted transition hover:border-sw-primary/50 hover:text-sw-text"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <Select
                ariaLabel="Select month"
                value={selectedMonth}
                onChange={(val) => setSelectedMonth(Number(val))}
                options={MONTH_OPTIONS}
                className="min-w-0 flex-1 sm:w-36 sm:flex-initial"
                buttonClassName="h-9 px-2.5 py-0 text-xs"
              />

              <Select
                ariaLabel="Select year"
                value={selectedYear}
                onChange={(val) => setSelectedYear(Number(val))}
                options={yearOptions}
                className="w-[5.25rem] shrink-0 sm:w-24"
                buttonClassName="h-9 px-2.5 py-0 text-xs tabular-nums"
              />

              <button
                type="button"
                onClick={() => handleStepMonth(1)}
                aria-label="Next month"
                className="flex h-9 w-8 shrink-0 items-center justify-center rounded-xl border border-sw-border bg-sw-bg text-sw-muted transition hover:border-sw-primary/50 hover:text-sw-text"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (isCurrentMonth && period === 'this_month') return;
                setSelectedYear(currentPeriod.year);
                setSelectedMonth(currentPeriod.month);
                if (isCurrentMonth) loadSelectedPeriod(currentPeriod.year, currentPeriod.month);
              }}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                isCurrentMonth && period === 'this_month'
                  ? 'bg-sw-primary text-white'
                  : 'bg-sw-accentSubtle text-sw-primary hover:opacity-90'
              }`}
            >
              This Month
            </button>
            <button
              type="button"
              onClick={() => {
                const d = new Date(currentPeriod.year, currentPeriod.month - 2, 1);
                setSelectedYear(d.getFullYear());
                setSelectedMonth(d.getMonth() + 1);
              }}
              className="rounded-lg bg-sw-accentSubtle px-2.5 py-1 text-[11px] font-semibold text-sw-primary transition hover:opacity-90"
            >
              Last Month
            </button>
            <button
              type="button"
              onClick={handleSelectThisYear}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                period === 'this_year'
                  ? 'bg-sw-primary text-white'
                  : 'bg-sw-accentSubtle text-sw-primary hover:opacity-90'
              }`}
            >
              This Year ({currentPeriod.year})
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-500">
          {error}
        </div>
      )}

      {/* B. Total Balance Card */}
      {isLoading && !dashboard ? (
        <div className="h-36 animate-pulse rounded-3xl bg-sw-accentSubtle" />
      ) : (
        <BalanceCard
          balancePaise={metrics?.netSavingsPaise || 0}
          deltaPaise={comparison?.expenseDeltaPaise || 0}
          deltaPercent={comparison?.expenseDeltaPercent ?? null}
          lastUpdatedText="just now"
          onQuickAdd={() => setShowExpenseModal(true)}
        />
      )}

      {/* C. Income and Expenses (Side-by-Side) */}
      <div className="grid grid-cols-2 gap-3">
        <SummaryCard
          type="income"
          label={period === 'this_year' ? 'Yearly Income' : 'Monthly Income'}
          amountPaise={metrics?.totalIncomePaise || 0}
          subtitle={
            period === 'this_year'
              ? `${currentPeriod.year} inflow`
              : isCurrentMonth
              ? 'This month inflow'
              : `${selectedMonthLabel} inflow`
          }
        />
        <SummaryCard
          type="expense"
          label={period === 'this_year' ? 'Yearly Expenses' : 'Monthly Expenses'}
          amountPaise={metrics?.totalExpensePaise || 0}
          subtitle={
            period === 'this_year'
              ? `${currentPeriod.year} outflow`
              : isCurrentMonth
              ? 'This month outflow'
              : `${selectedMonthLabel} outflow`
          }
        />
      </div>

      {/* D. Monthly Budget + E. Weekly Spending Chart */}
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <BudgetCard
          limitPaise={metrics?.monthlyBudgetPaise || 0}
          spentPaise={comparison?.currentMonthExpensePaise || 0}
          periodNote={!isCurrentMonth || period === 'this_year' ? 'Current month' : ''}
          onConfigure={() => setShowBudgetModal(true)}
        />

        <SpendingChart
          weeklySpending={charts?.weeklySpending || []}
          weeklyTotalPaise={comparison?.weeklyTotalExpensePaise || 0}
          avgDailyPaise={metrics?.avgDailySpendingPaise || 0}
          timeZone={userTimezone}
        />
      </div>

      {/* F. Category Breakdown */}
      <section className="min-w-0 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-sw-text">Category Breakdown</h3>
          <Link
            to="/categories"
            className="inline-flex items-center gap-0.5 text-xs font-semibold text-sw-primary hover:underline"
          >
            <span>View All</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {isLoading && !dashboard ? (
          <LoadingSkeleton count={4} />
        ) : topCategories.length === 0 ? (
          <EmptyState
            title="No categorized spending yet"
            description="Add an expense to see category-wise breakdown."
          />
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {topCategories.map((cat) => (
              <CategoryCard
                key={cat.id}
                category={cat}
                onClick={() => navigate(`/expenses?categoryId=${cat.id}`)}
              />
            ))}
          </div>
        )}
      </section>

      {/* G. Recent Transactions */}
      <section className="min-w-0 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-sw-text">Recent Transactions</h3>
          <Link
            to="/expenses"
            className="inline-flex items-center gap-0.5 text-xs font-semibold text-sw-primary hover:underline"
          >
            <span>View All</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recentTransactions.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title="No recent transactions"
            description="Tap Quick Add Expense to log your first rupee spend."
          />
        ) : (
          <div className="space-y-2">
            {recentTransactions.map((tx) => (
              <TransactionItem
                key={tx.id}
                transaction={tx}
                timeZone={userTimezone}
                onClick={() => navigate('/expenses')}
              />
            ))}
          </div>
        )}
      </section>

      {/* Partner Money Overview */}
      <section className="sw-card space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sw-accentSubtle text-sw-primary">
              <HandCoins className="h-4.5 w-4.5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-sw-text sm:text-base">Partner Money</h3>
              <p className="text-[11px] text-sw-muted">Loans, repayments, gifts &amp; advances</p>
            </div>
          </div>

          <div className="flex w-full items-center gap-2 sm:w-auto">
            <button
              type="button"
              onClick={() => setShowSendMoneyModal(true)}
              className="sw-btn-primary inline-flex flex-1 items-center justify-center gap-1.5 px-3.5 py-2 text-xs sm:flex-initial"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Send Money</span>
            </button>
            <Link
              to="/partner-money"
              className="sw-btn-secondary inline-flex items-center justify-center gap-1 px-3 py-2 text-xs"
            >
              <span>Manage</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <div className="rounded-2xl border border-sw-border bg-sw-bg/60 p-3">
            <div className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-sw-primary" />
              <p className="truncate text-[10px] font-medium text-sw-muted sm:text-[11px]">Sent</p>
            </div>
            <p className="mt-1.5 truncate text-sm font-bold tabular-nums text-sw-primary sm:text-base">
              {formatPaiseToINR(partnerSummary.totalSentPaise)}
            </p>
          </div>
          <div className="rounded-2xl border border-sw-border bg-sw-bg/60 p-3">
            <div className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              <p className="truncate text-[10px] font-medium text-sw-muted sm:text-[11px]">
                Received
              </p>
            </div>
            <p className="mt-1.5 truncate text-sm font-bold tabular-nums text-emerald-500 sm:text-base">
              {formatPaiseToINR(partnerSummary.totalRepaidToMePaise)}
            </p>
          </div>
          <div className="rounded-2xl border border-sw-border bg-sw-bg/60 p-3">
            <div className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              <p className="truncate text-[10px] font-medium text-sw-muted sm:text-[11px]">
                Outstanding
              </p>
            </div>
            <p className="mt-1.5 truncate text-sm font-bold tabular-nums text-amber-500 sm:text-base">
              {formatPaiseToINR(partnerSummary.outstandingReceivablePaise)}
            </p>
          </div>
        </div>

        {recentPartnerTransfers.length > 0 && (
          <div className="divide-y divide-sw-border overflow-hidden rounded-2xl border border-sw-border bg-sw-bg/40">
            {recentPartnerTransfers.map((t) => {
              const isSent = t.direction === 'SENT';
              const isRepaid = t.repaymentStatus === 'REPAID';
              const isGift = t.transferType === 'GIFT';
              const statusLabel = isRepaid
                ? 'Repaid'
                : isGift
                ? 'Gift'
                : `Due ${formatPaiseToINR(t.outstandingPaise)}`;
              const statusClass = isRepaid
                ? 'bg-emerald-500/10 text-emerald-500'
                : isGift
                ? 'bg-sw-accentSubtle text-sw-primary'
                : 'bg-amber-500/10 text-amber-500';

              return (
                <Link
                  key={t.id}
                  to={`/partner-money/transfers/${t.id}`}
                  className="flex items-center justify-between gap-3 px-3.5 py-3 transition hover:bg-sw-surface/70"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                        isSent
                          ? 'bg-sw-accentSubtle text-sw-primary'
                          : 'bg-emerald-500/10 text-emerald-500'
                      }`}
                    >
                      {isSent ? (
                        <ArrowUpRight className="h-4 w-4" />
                      ) : (
                        <ArrowDownLeft className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-sw-text first-letter:uppercase sm:text-sm">
                        {t.purpose}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-sw-muted">
                        {isSent ? `To ${t.partner?.name}` : `From ${t.partner?.name}`} &bull;{' '}
                        <span className="capitalize">{t.transferType?.toLowerCase()}</span>
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p
                      className={`text-xs font-bold tabular-nums sm:text-sm ${
                        isSent ? 'text-sw-primary' : 'text-emerald-500'
                      }`}
                    >
                      {isSent ? '-' : '+'}
                      {formatPaiseToINR(t.amountPaise)}
                    </p>
                    <span
                      className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusClass}`}
                    >
                      {statusLabel}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <ExpenseFormModal
        isOpen={showExpenseModal}
        quickMode
        title="Quick Add Expense"
        onClose={() => setShowExpenseModal(false)}
        onSuccess={() => {
          addToast({ type: 'success', message: 'Expense added!' });
          fetchDashboard();
        }}
      />

      <QuickIncomeModal
        isOpen={showIncomeModal}
        onClose={() => setShowIncomeModal(false)}
      />

      <BudgetGoalModal
        isOpen={showBudgetModal}
        currentBudgetPaise={metrics?.monthlyBudgetPaise || 0}
        onClose={() => setShowBudgetModal(false)}
      />

      <SendMoneyModal
        isOpen={showSendMoneyModal}
        onClose={() => setShowSendMoneyModal(false)}
      />
    </div>
  );
}
