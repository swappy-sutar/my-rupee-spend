import { ArrowDownLeft, BarChart3, ChevronRight, Compass, Receipt } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BalanceCard } from '../components/dashboard/BalanceCard';
import { BudgetCard } from '../components/dashboard/BudgetCard';
import { BudgetGoalModal } from '../components/dashboard/BudgetGoalModal';
import { CategoryCard } from '../components/dashboard/CategoryCard';
import { QuickIncomeModal } from '../components/dashboard/QuickIncomeModal';
import { SpendingChart } from '../components/dashboard/SpendingChart';
import { SummaryCard } from '../components/dashboard/SummaryCard';
import { TransactionItem } from '../components/dashboard/TransactionItem';
import { TripCard } from '../components/dashboard/TripCard';
import { ExpenseFormModal } from '../components/expenses/ExpenseFormModal';
import { EmptyState } from '../components/ui/EmptyState';
import { LoadingSkeleton } from '../components/ui/LoadingSkeleton';
import { useAuthStore } from '../store/useAuthStore';
import { useDashboardStore } from '../store/useDashboardStore';
import { useExpenseStore } from '../store/useExpenseStore';
import { useToastStore } from '../store/useToastStore';
import { useTripStore } from '../store/useTripStore';

export function DashboardPage() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const userTimezone = user?.timezone || 'Asia/Kolkata';

  const { dashboard, isLoading, error, fetchDashboard } = useDashboardStore();
  const { expenses, fetchExpenses, fetchCategories } = useExpenseStore();
  const { trips, fetchTripsAndHistory } = useTripStore();
  const addToast = useToastStore((state) => state.addToast);

  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [showIncomeModal, setShowIncomeModal] = useState(false);
  const [showBudgetModal, setShowBudgetModal] = useState(false);

  useEffect(() => {
    fetchCategories();
    fetchDashboard();
    fetchExpenses();
    fetchTripsAndHistory();
  }, [fetchCategories, fetchDashboard, fetchExpenses, fetchTripsAndHistory]);

  const metrics = dashboard?.metrics;
  const comparison = dashboard?.comparison;
  const charts = dashboard?.charts;
  const recentTransactions = expenses.slice(0, 5);
  const recentTrips = trips.slice(0, 3);
  const topCategories = (charts?.categoryBreakdown || []).slice(0, 6);

  return (
    <div className="space-y-5">
      {/* Quick Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-sw-text sm:text-xl">
            Hello, {user?.name?.split(' ')[0] || 'there'}
          </h2>
          <p className="text-xs text-sw-muted">Here is your financial overview</p>
        </div>
        <div className="flex items-center gap-2">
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
          label="Monthly Income"
          amountPaise={metrics?.totalIncomePaise || 0}
          subtitle="This month inflow"
        />
        <SummaryCard
          type="expense"
          label="Monthly Expenses"
          amountPaise={metrics?.totalExpensePaise || 0}
          subtitle="This month outflow"
        />
      </div>

      {/* D. Monthly Budget + E. Weekly Spending Chart */}
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <BudgetCard
          limitPaise={metrics?.monthlyBudgetPaise || 0}
          spentPaise={comparison?.currentMonthExpensePaise || 0}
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

      {/* G. Recent Transactions & H. Recent Trips */}
      <div className="grid min-w-0 gap-5 lg:grid-cols-2">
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

        <section className="min-w-0 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-sw-text">Recent Trips</h3>
            <Link
              to="/trips"
              className="inline-flex items-center gap-0.5 text-xs font-semibold text-sw-primary hover:underline"
            >
              <span>Travel History</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentTrips.length === 0 ? (
            <EmptyState
              icon={Compass}
              title="No trips logged"
              description="Record a trip to track distance, activities, and travel spend."
            />
          ) : (
            <div className="space-y-2">
              {recentTrips.map((trip) => (
                <TripCard key={trip.id} trip={trip} timeZone={userTimezone} />
              ))}
            </div>
          )}
        </section>
      </div>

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
    </div>
  );
}
