import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EXPENSE_SORT_OPTIONS, PAYMENT_METHODS } from '../../constants/expenseConstants';
import { useExpenseStore } from '../../store/useExpenseStore';
import { SearchBar } from '../ui/SearchBar';
import { Select } from '../ui/Select';

export function ExpenseFilters() {
  const { filters, categories, setFilters, resetFilters } = useExpenseStore();
  const [searchText, setSearchText] = useState(filters.search);
  const [showAdvanced, setShowAdvanced] = useState(false);

  useEffect(() => {
    setSearchText(filters.search);
  }, [filters.search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchText !== filters.search) {
        setFilters({ search: searchText });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchText, filters.search, setFilters]);

  const sortValue = `${filters.sortBy}:${filters.sortOrder}`;

  const activeAdvancedCount = [
    filters.paymentMethod,
    filters.startDate,
    filters.endDate,
  ].filter(Boolean).length;

  const handleSortChange = (nextVal) => {
    const [sortBy, sortOrder] = nextVal.split(':');
    setFilters({ sortBy, sortOrder, page: 1 });
  };

  const expenseCategories = categories.filter((c) => c.type !== 'income');

  return (
    <div className="space-y-3">
      {/* Search + Advanced Filter Toggle */}
      <div className="flex items-center gap-2">
        <SearchBar
          value={searchText}
          onChange={setSearchText}
          placeholder="Search title, description, or notes..."
          className="flex-1"
        />

        <button
          type="button"
          onClick={() => setShowAdvanced((prev) => !prev)}
          aria-label="Toggle advanced filters"
          className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition ${
            showAdvanced || activeAdvancedCount > 0
              ? 'border-sw-primary bg-sw-accentSubtle text-sw-primary'
              : 'border-sw-border bg-sw-surface text-sw-muted hover:text-sw-text'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Filters</span>
          {activeAdvancedCount > 0 && (
            <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-sw-primary px-1 text-[10px] font-bold text-white">
              {activeAdvancedCount}
            </span>
          )}
        </button>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        <button
          type="button"
          onClick={() => setFilters({ categoryId: '', page: 1 })}
          style={
            !filters.categoryId
              ? { backgroundColor: 'var(--primary)', borderColor: 'var(--primary)', color: '#ffffff' }
              : undefined
          }
          className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-semibold transition active:scale-95 ${
            !filters.categoryId
              ? 'border-sw-primary bg-sw-primary text-white shadow-sm'
              : 'border-sw-border bg-sw-surface text-sw-text hover:bg-sw-brandSoft'
          }`}
        >
          All
        </button>

        {expenseCategories.map((cat) => {
          const active = filters.categoryId === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setFilters({ categoryId: active ? '' : cat.id, page: 1 })}
              style={
                active
                  ? { backgroundColor: 'var(--primary)', borderColor: 'var(--primary)', color: '#ffffff' }
                  : undefined
              }
              className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-medium transition active:scale-95 ${
                active
                  ? 'border-sw-primary bg-sw-primary text-white shadow-sm'
                  : 'border-sw-border bg-sw-surface text-sw-text hover:bg-sw-brandSoft'
              }`}
            >
              {cat.name}
            </button>
          );
        })}
      </div>

      {/* Collapsible Advanced Filters */}
      {showAdvanced && (
        <div className="sw-card grid gap-2.5 p-3.5 sm:grid-cols-2 lg:grid-cols-5">
          <Select
            ariaLabel="Sort expenses"
            value={sortValue}
            onChange={handleSortChange}
            options={EXPENSE_SORT_OPTIONS}
          />

          <Select
            ariaLabel="Filter by payment method"
            value={filters.paymentMethod}
            onChange={(paymentMethod) => setFilters({ paymentMethod })}
            options={[
              { value: '', label: 'All payment methods' },
              ...PAYMENT_METHODS,
            ]}
          />

          <div className="grid grid-cols-2 gap-2.5 lg:col-span-2">
            <input
              type="date"
              aria-label="Start date"
              value={filters.startDate}
              onChange={(e) => setFilters({ startDate: e.target.value })}
              className="sw-input min-w-0 py-2 text-xs"
            />

            <input
              type="date"
              aria-label="End date"
              value={filters.endDate}
              onChange={(e) => setFilters({ endDate: e.target.value })}
              className="sw-input min-w-0 py-2 text-xs"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setSearchText('');
              resetFilters();
            }}
            className="sw-btn-secondary inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" />
            <span>Reset</span>
          </button>

          {filters.startDate && filters.endDate && filters.startDate > filters.endDate && (
            <p className="text-xs text-rose-500 sm:col-span-2 lg:col-span-5">
              Start date cannot be after end date.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
