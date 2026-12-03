import { ChevronLeft, ChevronRight, Plus, ReceiptText } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ExpenseDetailDrawer } from '../components/expenses/ExpenseDetailDrawer';
import { ExpenseFilters } from '../components/expenses/ExpenseFilters';
import { ExpenseFormModal } from '../components/expenses/ExpenseFormModal';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { LoadingSkeleton } from '../components/ui/LoadingSkeleton';
import { PageHeader } from '../components/ui/PageHeader';
import { useAuthStore } from '../store/useAuthStore';
import { useExpenseStore } from '../store/useExpenseStore';
import { CategoryIcon } from '../utils/categoryIcons';
import { formatDayGroupLabel, formatUtcTime, toDateInputValue } from '../utils/dateUtils';
import { formatPaiseToINR } from '../utils/formatCurrency';

export function ExpensesPage() {
  const [searchParams] = useSearchParams();
  const userTimezone = useAuthStore((state) => state.user?.timezone || 'Asia/Kolkata');
  const {
    expenses,
    meta,
    filters,
    isLoadingExpenses,
    error,
    fetchCategories,
    fetchExpenses,
    deleteExpense,
    setFilters,
  } = useExpenseStore();

  const [modalState, setModalState] = useState({
    isOpen: false,
    quickMode: false,
    expense: null,
  });
  const [selectedExpense, setSelectedExpense] = useState(null);

  const urlCategoryId = searchParams.get('categoryId');

  useEffect(() => {
    if (urlCategoryId) {
      setFilters({ categoryId: urlCategoryId, page: 1 });
    }
  }, [urlCategoryId, setFilters]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    fetchExpenses();
  }, [filters, fetchExpenses]);

  const groupedExpenses = useMemo(() => {
    const groups = [];
    const groupMap = new Map();

    for (const expense of expenses) {
      const ymd = toDateInputValue(expense.expenseDate, userTimezone) || 'unknown';
      let group = groupMap.get(ymd);
      if (!group) {
        group = {
          ymd,
          label: formatDayGroupLabel(ymd, userTimezone),
          totalPaise: 0,
          items: [],
        };
        groupMap.set(ymd, group);
        groups.push(group);
      }
      group.items.push(expense);
      group.totalPaise += expense.amountPaise || 0;
    }

    return groups;
  }, [expenses, userTimezone]);

  const openAddModal = (quickMode = false) => {
    setModalState({ isOpen: true, quickMode, expense: null });
  };

  const openEditModal = (expense) => {
    setSelectedExpense(null);
    setModalState({ isOpen: true, quickMode: false, expense });
  };

  const closeModal = () => {
    setModalState({ isOpen: false, quickMode: false, expense: null });
  };

  return (
    <div className="space-y-4 pb-24 sm:pb-10">
      <PageHeader
        title="Expenses"
        subtitle={
          <>
            {meta.total} transaction{meta.total === 1 ? '' : 's'} &bull; Total:{' '}
            <span className="font-semibold text-sw-text tabular-nums">
              {formatPaiseToINR(meta.filteredTotalPaise || 0)}
            </span>
          </>
        }
      />

      <ExpenseFilters />

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-500">
          {error}
        </div>
      )}

      {isLoadingExpenses ? (
        <LoadingSkeleton variant="list" count={5} />
      ) : expenses.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="No expenses found"
          description="Add your first rupee expense or adjust your search and filter criteria."
          action={
            <Button onClick={() => openAddModal(false)}>
              <Plus className="h-4 w-4" />
              <span>Add Expense</span>
            </Button>
          }
        />
      ) : (
        <>
          <div className="space-y-5">
            {groupedExpenses.map((group) => (
              <section key={group.ymd} className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-sm font-medium text-sw-muted">{group.label}</h3>
                  <span className="text-xs font-medium text-sw-muted tabular-nums">
                    -{formatPaiseToINR(group.totalPaise)}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {group.items.map((expense) => {
                    const catColor = expense.category?.color || '#7C3AED';
                    return (
                      <button
                        key={expense.id}
                        type="button"
                        onClick={() => setSelectedExpense(expense)}
                        className="sw-card sw-card-hover flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <span
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
                            style={{
                              backgroundColor: `${catColor}18`,
                              color: catColor,
                            }}
                          >
                            <CategoryIcon name={expense.category?.icon} className="h-5 w-5" />
                          </span>

                          <div className="min-w-0">
                            <p className="truncate text-[15px] font-semibold text-sw-text first-letter:uppercase">
                              {expense.title}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-sw-muted">
                              {expense.category?.name || 'Uncategorized'} &middot;{' '}
                              {formatUtcTime(expense.expenseDate, userTimezone)}
                            </p>
                          </div>
                        </div>

                        <span className="shrink-0 text-[15px] font-bold text-sw-text tabular-nums">
                          -{formatPaiseToINR(expense.amountPaise)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>

          {/* Pagination */}
          {meta.totalPages > 1 && (
            <div className="sw-card flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
              <span className="text-xs text-sw-muted">
                Page {meta.page} of {meta.totalPages} ({meta.total} total)
              </span>

              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={!meta.hasPrevPage}
                  onClick={() => setFilters({ page: meta.page - 1 })}
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Prev</span>
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={!meta.hasNextPage}
                  onClick={() => setFilters({ page: meta.page + 1 })}
                >
                  <span>Next</span>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Desktop Floating + Action Button (mobile uses BottomNavigation FAB) */}
      <button
        type="button"
        onClick={() => openAddModal(true)}
        aria-label="Quick add expense"
        style={{ background: 'linear-gradient(135deg, #6D28D9 0%, #9333EA 100%)' }}
        className="fixed bottom-8 right-8 z-30 hidden h-14 w-14 items-center justify-center rounded-full text-white shadow-lg transition hover:scale-105 active:scale-95 lg:flex"
      >
        <Plus className="h-6 w-6" />
      </button>

      <ExpenseFormModal
        isOpen={modalState.isOpen}
        quickMode={modalState.quickMode}
        initialExpense={modalState.expense}
        title={
          modalState.expense
            ? 'Edit Expense'
            : modalState.quickMode
              ? 'Quick Add Expense'
              : 'Add Expense'
        }
        onClose={closeModal}
      />

      <ExpenseDetailDrawer
        expense={selectedExpense}
        onClose={() => setSelectedExpense(null)}
        onEdit={openEditModal}
        onDelete={deleteExpense}
      />
    </div>
  );
}
