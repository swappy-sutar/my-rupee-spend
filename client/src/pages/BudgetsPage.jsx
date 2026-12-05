import {
  AlertTriangle,
  CalendarClock,
  Pause,
  Pencil,
  PiggyBank,
  Play,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { BudgetFormModal } from '../components/budgets/BudgetFormModal';
import { RecurringFormModal } from '../components/budgets/RecurringFormModal';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ConfirmationDialog } from '../components/ui/ConfirmationDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { LoadingSkeleton } from '../components/ui/LoadingSkeleton';
import { PageHeader } from '../components/ui/PageHeader';
import { ProgressBar } from '../components/ui/ProgressBar';
import { PAYMENT_METHOD_LABELS } from '../constants/expenseConstants';
import { useAuthStore } from '../store/useAuthStore';
import { useBudgetStore } from '../store/useBudgetStore';
import { useRecurringStore } from '../store/useRecurringStore';
import { CategoryIcon } from '../utils/categoryIcons';
import { formatUtcToTimezone } from '../utils/dateUtils';
import { formatPaiseToINR } from '../utils/formatCurrency';
import { showError } from '../utils/toast';

export function BudgetsPage() {
  const userTimezone = useAuthStore((state) => state.user?.timezone || 'Asia/Kolkata');
  const {
    overview,
    alerts,
    budgets,
    isLoading: budgetsLoading,
    error: budgetsError,
    fetchBudgets,
    deleteBudget,
  } = useBudgetStore();

  const {
    items: recurringItems,
    isLoading: recurringLoading,
    error: recurringError,
    fetchRecurring,
    updateRecurring,
    deleteRecurring,
    processDue,
  } = useRecurringStore();

  const [budgetModal, setBudgetModal] = useState({ isOpen: false, budget: null });
  const [recurringModal, setRecurringModal] = useState({ isOpen: false, item: null });
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [processingDue, setProcessingDue] = useState(false);
  const [processMsg, setProcessMsg] = useState('');
  const [processError, setProcessError] = useState('');

  useEffect(() => {
    fetchBudgets();
    fetchRecurring();
  }, [fetchBudgets, fetchRecurring]);

  const handleProcessDue = async () => {
    setProcessingDue(true);
    setProcessMsg('');
    setProcessError('');
    try {
      const result = await processDue();
      await fetchBudgets();
      setProcessMsg(
        `Processed ${result.processedRules} due rule(s): created ${result.createdCount} expense(s), skipped ${result.skippedDuplicateCount} duplicate(s).`
      );
    } catch (err) {
      setProcessError(err?.message || 'Unable to process due recurring expenses');
    } finally {
      setProcessingDue(false);
    }
  };

  return (
    <div className="space-y-8 pb-20 sm:pb-6">
      {/* SECTION 1: BUDGETS */}
      <section className="space-y-5">
        <PageHeader
          title="Budgets & Spending Alerts"
          subtitle={`Monitor overall and category-specific limits in ${userTimezone}`}
          actions={
            <Button size="sm" onClick={() => setBudgetModal({ isOpen: true, budget: null })}>
              <Plus className="h-4 w-4" />
              <span>New Budget</span>
            </Button>
          }
        />

        {/* Budget Overview */}
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sw-card p-4">
            <p className="text-xs font-medium text-sw-muted">Overall Monthly Limit</p>
            <p className="mt-2 text-2xl font-bold text-sw-text">
              {overview?.overallMonthlyLimitPaise
                ? formatPaiseToINR(overview.overallMonthlyLimitPaise)
                : 'Not set'}
            </p>
            <p className="mt-1 text-[11px] text-sw-muted">
              {overview?.activeBudgetCount || 0} active budget(s)
            </p>
          </div>

          <div className="sw-card p-4">
            <p className="text-xs font-medium text-sw-muted">Monthly Spent</p>
            <p className="mt-2 text-2xl font-bold text-sw-text">
              {formatPaiseToINR(overview?.overallMonthlySpentPaise || 0)}
            </p>
            <p className="mt-1 text-[11px] text-sw-muted">Actual tracked spending</p>
          </div>

          <div className="sw-card p-4">
            <p className="text-xs font-medium text-sw-muted">Monthly Remaining</p>
            <p
              className={`mt-2 text-2xl font-bold ${
                overview?.overallMonthlyRemainingPaise !== null &&
                overview?.overallMonthlyRemainingPaise < 0
                  ? 'text-rose-500'
                  : 'text-emerald-500'
              }`}
            >
              {overview?.overallMonthlyRemainingPaise !== null &&
              overview?.overallMonthlyRemainingPaise !== undefined
                ? formatPaiseToINR(overview.overallMonthlyRemainingPaise)
                : '—'}
            </p>
            <p className="mt-1 text-[11px] text-sw-muted">
              {overview?.alertCount || 0} active alert(s)
            </p>
          </div>
        </div>

        {/* Spending Alerts */}
        {alerts.length > 0 && (
          <div className="space-y-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
              <AlertTriangle className="h-4 w-4" />
              <span>Spending Alerts</span>
            </div>
            <ul className="space-y-1 text-xs">
              {alerts.map((alert) => (
                <li
                  key={alert.budgetId}
                  className={
                    alert.alertState === 'exceeded'
                      ? 'font-medium text-rose-500'
                      : 'text-amber-700 dark:text-amber-300'
                  }
                >
                  &bull; {alert.message}
                </li>
              ))}
            </ul>
          </div>
        )}

        {budgetsError && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-500">
            {budgetsError}
          </div>
        )}

        {budgetsLoading ? (
          <LoadingSkeleton variant="card" count={3} />
        ) : budgets.length === 0 ? (
          <EmptyState
            icon={PiggyBank}
            title="No budgets configured yet"
            description="Create an overall monthly budget or category-specific spending limits."
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {budgets.map((b) => {
              const barColor =
                b.alertState === 'exceeded'
                  ? '#EF4444'
                  : b.alertState === 'warning'
                    ? '#F59E0B'
                    : b.category?.color || '#7C3AED';

              return (
                <div key={b.id} className="sw-card space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
                        style={{ backgroundColor: b.category?.color || '#7C3AED' }}
                      >
                        <CategoryIcon name={b.category?.icon || 'indian-rupee'} className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-sw-text">{b.name}</h3>
                        <p className="text-[11px] capitalize text-sw-muted">
                          {b.period} &bull; Alert @ {b.alertThresholdPercent}%
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setBudgetModal({ isOpen: true, budget: b })}
                        aria-label={`Edit ${b.name}`}
                        className="rounded-lg p-1.5 text-sw-muted transition hover:bg-sw-brandSoft hover:text-sw-primary"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDelete({ type: 'budget', id: b.id, name: b.name })
                        }
                        aria-label={`Delete ${b.name}`}
                        className="rounded-lg p-1.5 text-sw-muted transition hover:bg-rose-500/10 hover:text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-sw-muted">
                        {formatPaiseToINR(b.spentPaise)} / {formatPaiseToINR(b.limitPaise)}
                      </span>
                      <span
                        className={`font-semibold ${
                          b.alertState === 'exceeded'
                            ? 'text-rose-500'
                            : b.alertState === 'warning'
                              ? 'text-amber-500'
                              : 'text-emerald-500'
                        }`}
                      >
                        {b.utilizationPercent}%
                      </span>
                    </div>
                    <ProgressBar percent={b.utilizationPercent} color={barColor} />
                    <p className="text-[11px] text-sw-muted">
                      {b.remainingPaise >= 0
                        ? `Remaining: ${formatPaiseToINR(b.remainingPaise)}`
                        : `Exceeded by ${formatPaiseToINR(Math.abs(b.remainingPaise))}`}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* SECTION 2: RECURRING EXPENSES */}
      <section className="space-y-4">
        <PageHeader
          title="Recurring Expenses"
          subtitle="Automate Rent, Internet, Subscriptions, and EMIs with duplicate protection"
          actions={
            <>
              <Button
                variant="secondary"
                size="sm"
                disabled={processingDue}
                onClick={handleProcessDue}
              >
                <RefreshCw className={`h-3.5 w-3.5 ${processingDue ? 'animate-spin' : ''}`} />
                <span>Run Due Now</span>
              </Button>
              <Button size="sm" onClick={() => setRecurringModal({ isOpen: true, item: null })}>
                <Plus className="h-4 w-4" />
                <span>Add Recurring</span>
              </Button>
            </>
          }
        />

        {processMsg && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-600 dark:text-emerald-300">
            {processMsg}
          </div>
        )}

        {(processError || recurringError) && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-500">
            {processError || recurringError}
          </div>
        )}

        {recurringLoading ? (
          <LoadingSkeleton variant="list" count={3} />
        ) : recurringItems.length === 0 ? (
          <EmptyState
            icon={CalendarClock}
            title="No recurring expenses scheduled"
            description="Schedule daily, weekly, monthly, or yearly expenses."
          />
        ) : (
          <div className="sw-card divide-y divide-sw-border">
            {recurringItems.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
                    style={{ backgroundColor: item.category?.color || '#7C3AED' }}
                  >
                    <CategoryIcon name={item.category?.icon || 'tag'} className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold text-sw-text first-letter:uppercase">{item.title}</p>
                      <Badge variant="purple" className="uppercase">
                        {item.frequency}
                      </Badge>
                      {!item.isActive && <Badge variant="warning">PAUSED</Badge>}
                    </div>
                    <p className="mt-0.5 text-xs text-sw-muted">
                      {item.category?.name || 'Category'} &bull;{' '}
                      {PAYMENT_METHOD_LABELS[item.paymentMethod] || item.paymentMethod} &bull; Next
                      run: {formatUtcToTimezone(item.nextRunAt, userTimezone)}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span className="text-sm font-bold text-sw-text">
                    {formatPaiseToINR(item.amountPaise)}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateRecurring(item.id, { isActive: !item.isActive })}
                    title={item.isActive ? 'Pause' : 'Resume'}
                    className="rounded-lg p-1.5 text-sw-muted transition hover:bg-sw-brandSoft hover:text-sw-primary"
                  >
                    {item.isActive ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRecurringModal({ isOpen: true, item })}
                    aria-label={`Edit ${item.title}`}
                    className="rounded-lg p-1.5 text-sw-muted transition hover:bg-sw-brandSoft hover:text-sw-primary"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmDelete({ type: 'recurring', id: item.id, name: item.title })
                    }
                    aria-label={`Delete ${item.title}`}
                    className="rounded-lg p-1.5 text-sw-muted transition hover:bg-rose-500/10 hover:text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <BudgetFormModal
        isOpen={budgetModal.isOpen}
        initialBudget={budgetModal.budget}
        onClose={() => setBudgetModal({ isOpen: false, budget: null })}
      />

      <RecurringFormModal
        isOpen={recurringModal.isOpen}
        initialItem={recurringModal.item}
        onClose={() => setRecurringModal({ isOpen: false, item: null })}
      />

      <ConfirmationDialog
        isOpen={Boolean(confirmDelete)}
        title={confirmDelete?.type === 'budget' ? 'Delete Budget' : 'Delete Recurring Expense'}
        message={`Are you sure you want to delete "${confirmDelete?.name || ''}"? Already recorded expenses will not be affected.`}
        confirmLabel="Delete"
        isLoading={isDeleting}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (!confirmDelete) return;
          setIsDeleting(true);
          try {
            if (confirmDelete.type === 'budget') {
              await deleteBudget(confirmDelete.id);
            } else {
              await deleteRecurring(confirmDelete.id);
            }
            setConfirmDelete(null);
          } catch (err) {
            showError(err?.message || 'Unable to delete');
          } finally {
            setIsDeleting(false);
          }
        }}
      />
    </div>
  );
}
