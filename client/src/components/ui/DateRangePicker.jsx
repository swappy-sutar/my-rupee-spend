import { ArrowRight, CalendarDays } from 'lucide-react';

export function DateRangePicker({ startDate, endDate, onChangeStart, onChangeEnd, className = '' }) {
  return (
    <div
      className={`inline-flex flex-wrap items-center gap-2 rounded-xl border border-sw-border bg-sw-brandSoft p-1.5 ${className}`}
      style={{ backgroundColor: 'var(--surface-secondary)', borderColor: 'var(--border)' }}
    >
      <span className="hidden pl-1.5 text-sw-primary sm:inline-flex">
        <CalendarDays className="h-4 w-4" />
      </span>
      <input
        type="date"
        aria-label="Start date"
        value={startDate}
        onChange={(e) => onChangeStart(e.target.value)}
        className="sw-input w-auto px-2.5 py-1.5 text-xs font-medium"
      />
      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-sw-muted" />
      <input
        type="date"
        aria-label="End date"
        value={endDate}
        onChange={(e) => onChangeEnd(e.target.value)}
        className="sw-input w-auto px-2.5 py-1.5 text-xs font-medium"
      />
    </div>
  );
}
