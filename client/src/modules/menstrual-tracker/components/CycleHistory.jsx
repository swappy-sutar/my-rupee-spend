import { CalendarHeart, Plus, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../../components/ui/EmptyState';
import { SearchBar } from '../../../components/ui/SearchBar';
import { CycleHistoryCard } from './CycleHistoryCard';

const MONTHS = [
  { value: '', label: 'All Months' },
  { value: '1', label: 'January' },
  { value: '2', label: 'February' },
  { value: '3', label: 'March' },
  { value: '4', label: 'April' },
  { value: '5', label: 'May' },
  { value: '6', label: 'June' },
  { value: '7', label: 'July' },
  { value: '8', label: 'August' },
  { value: '9', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' },
];

export function CycleHistory({
  periods = [],
  meta,
  search,
  month,
  year,
  onSearchChange,
  onMonthChange,
  onYearChange,
  onPageChange,
  onRequestDelete,
  isReadOnly = false,
}) {
  const [expandedId, setExpandedId] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const activeFilterCount = [month, year].filter(Boolean).length;

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <SearchBar
            value={search}
            onChange={onSearchChange}
            placeholder="Search by YYYY-MM-DD or flow..."
            className="flex-1"
          />

          <button
            type="button"
            onClick={() => setShowFilters((prev) => !prev)}
            aria-label="Toggle cycle filters"
            aria-expanded={showFilters}
            className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition ${
              showFilters || activeFilterCount > 0
                ? 'border-sw-primary bg-sw-accentSubtle text-sw-primary'
                : 'border-sw-border bg-sw-surface text-sw-muted hover:text-sw-text'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Filters</span>
            {activeFilterCount > 0 && (
              <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-sw-primary px-1 text-[10px] font-bold text-white">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {showFilters && (
          <div className="mc-card grid gap-3 p-3.5 sm:grid-cols-2">
            <select
              aria-label="Filter by month"
              value={month}
              onChange={(e) => onMonthChange(e.target.value)}
              className="sw-input w-full text-xs sm:text-sm"
            >
              {MONTHS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>

            <input
              type="number"
              min={2000}
              max={2100}
              value={year}
              onChange={(e) => onYearChange(e.target.value)}
              placeholder="Year (e.g. 2026)"
              aria-label="Filter by year"
              className="sw-input w-full text-xs sm:text-sm"
            />
          </div>
        )}
      </div>

      {periods.length === 0 ? (
        <EmptyState
          icon={CalendarHeart}
          title="No Cycle Records Found"
          description="No menstrual period logs match your current filters yet. Log a period to build your private cycle timeline."
          action={
            !isReadOnly ? (
              <Link
                to="/menstrual-tracker/log-period"
                className="mc-cta inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm"
              >
                <Plus className="h-4 w-4" />
                <span>Log Period</span>
              </Link>
            ) : null
          }
        />
      ) : (
        <div className="space-y-3">
          {periods.map((record) => (
            <CycleHistoryCard
              key={record.id}
              record={record}
              isExpanded={expandedId === record.id}
              onToggleExpand={() =>
                setExpandedId((prev) => (prev === record.id ? null : record.id))
              }
              onRequestDelete={onRequestDelete}
              isReadOnly={isReadOnly}
            />
          ))}
        </div>
      )}

      {meta && meta.totalPages > 1 && (
        <div className="flex items-center justify-between pt-1 text-xs">
          <span style={{ color: 'var(--mc-muted)' }}>
            Page {meta.page} of {meta.totalPages} ({meta.total} total)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!meta.hasPrevPage}
              onClick={() => onPageChange(meta.page - 1)}
              className="sw-btn-secondary px-3 py-1.5 disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={!meta.hasNextPage}
              onClick={() => onPageChange(meta.page + 1)}
              className="sw-btn-secondary px-3 py-1.5 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
