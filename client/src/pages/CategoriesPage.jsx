import { ArrowUpRight, Lock, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CategoryFormModal } from '../components/categories/CategoryFormModal';
import { CategorySpendingChart } from '../components/categories/CategorySpendingChart';
import { DeleteCategoryModal } from '../components/categories/DeleteCategoryModal';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { DateRangePicker } from '../components/ui/DateRangePicker';
import { LoadingSkeleton } from '../components/ui/LoadingSkeleton';
import { PageHeader } from '../components/ui/PageHeader';
import { ProgressBar } from '../components/ui/ProgressBar';
import { Tabs } from '../components/ui/Tabs';
import { useCategoryStore } from '../store/useCategoryStore';
import { CategoryIcon } from '../utils/categoryIcons';
import { formatPaiseToINR } from '../utils/formatCurrency';

const TYPE_TABS = [
  { value: '', label: 'All' },
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
];

export function CategoriesPage() {
  const navigate = useNavigate();
  const {
    categories,
    grandTotalPaise,
    totalExpenseCount,
    filters,
    isLoading,
    error,
    setFilters,
    resetFilters,
    fetchCategorySpending,
  } = useCategoryStore();

  const [formModal, setFormModal] = useState({ isOpen: false, category: null });
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    fetchCategorySpending();
  }, [filters, fetchCategorySpending]);

  return (
    <div className="space-y-5 pb-20 sm:pb-6">
      <PageHeader
        title="Categories"
        subtitle={
          <>
            {categories.length} categories &bull; {totalExpenseCount} tracked expense
            {totalExpenseCount === 1 ? '' : 's'} &bull; Total:{' '}
            <span className="font-semibold text-sw-text">
              {formatPaiseToINR(grandTotalPaise)}
            </span>
          </>
        }
        actions={
          <Button size="sm" onClick={() => setFormModal({ isOpen: true, category: null })}>
            <Plus className="h-4 w-4" />
            <span>New Category</span>
          </Button>
        }
      />

      {/* Filters & Type Tabs */}
      <div className="sw-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          items={TYPE_TABS}
          value={filters.type}
          onChange={(type) => setFilters({ type })}
        />

        <div className="flex flex-wrap items-center gap-2">
          <DateRangePicker
            startDate={filters.startDate}
            endDate={filters.endDate}
            onChangeStart={(startDate) => setFilters({ startDate })}
            onChangeEnd={(endDate) => setFilters({ endDate })}
          />
          <Button variant="secondary" size="sm" onClick={resetFilters}>
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </Button>
        </div>
      </div>

      {filters.startDate && filters.endDate && filters.startDate > filters.endDate && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-500">
          Start date cannot be after end date.
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-500">
          {error}
        </div>
      )}

      {isLoading ? (
        <LoadingSkeleton variant="card" count={6} />
      ) : (
        <>
          <CategorySpendingChart categories={categories} />

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => (
              <div key={cat.id} className="sw-card flex flex-col justify-between p-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
                        style={{ backgroundColor: cat.color || '#7C3AED' }}
                      >
                        <CategoryIcon name={cat.icon} className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-sw-text">{cat.name}</h3>
                        <div className="mt-0.5 flex items-center gap-1.5">
                          <Badge variant="neutral" className="uppercase">
                            {cat.type}
                          </Badge>
                          {cat.isDefault ? (
                            <span className="inline-flex items-center gap-0.5 text-[10px] text-sw-muted">
                              <Lock className="h-2.5 w-2.5" />
                              Default
                            </span>
                          ) : (
                            <Badge variant="purple">Custom</Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    {!cat.isDefault && (
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setFormModal({ isOpen: true, category: cat })}
                          aria-label={`Edit ${cat.name}`}
                          className="rounded-lg p-1.5 text-sw-muted transition hover:bg-sw-brandSoft hover:text-sw-primary"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(cat)}
                          aria-label={`Delete ${cat.name}`}
                          className="rounded-lg p-1.5 text-sw-muted transition hover:bg-rose-500/10 hover:text-rose-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 space-y-1.5">
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="text-sw-muted">
                        {cat.expenseCount} item{cat.expenseCount === 1 ? '' : 's'}
                      </span>
                      <span className="font-semibold text-sw-text">
                        {formatPaiseToINR(cat.totalAmountPaise)} ({cat.percentage}%)
                      </span>
                    </div>
                    <ProgressBar
                      percent={cat.percentage}
                      color={cat.color || '#7C3AED'}
                      heightClass="h-1.5"
                    />
                  </div>
                </div>

                {cat.type !== 'income' && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => navigate(`/expenses?categoryId=${cat.id}`)}
                    className="mt-4 w-full"
                  >
                    <span>Filter expenses</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      <CategoryFormModal
        isOpen={formModal.isOpen}
        initialCategory={formModal.category}
        onClose={() => setFormModal({ isOpen: false, category: null })}
      />

      <DeleteCategoryModal
        category={deleteTarget}
        allCategories={categories}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
