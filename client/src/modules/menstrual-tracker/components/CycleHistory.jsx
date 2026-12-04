import { CalendarHeart, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../../components/ui/EmptyState';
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
}) {
  const [expandedId, setExpandedId] = useState(null);

  return (
    <div className="space-y-4">
      <div className="mc-card flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[200px] flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
            style={{ color: 'var(--mc-muted)' }}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by YYYY-MM-DD or flow..."
            className="sw-input pl-9 text-xs sm:text-sm"
          />
        </div>

        <select
          aria-label="Filter by month"
          value={month}
          onChange={(e) => onMonthChange(e.target.value)}
          className="sw-input w-full sm:w-40 text-xs sm:text-sm"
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
          className="sw-input w-full sm:w-36 text-xs sm:text-sm"
        />
      </div>

      {periods.length === 0 ? (
        <EmptyState
          icon={CalendarHeart}
          title="No Cycle Records Found"
          description="No menstrual period logs match your current filters yet. Log a period to build your private cycle timeline."
          action={
            <Link
              to="/menstrual-tracker/log-period"
              className="mc-cta inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm"
            >
              <Plus className="h-4 w-4" />
              <span>Log Period</span>
            </Link>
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
