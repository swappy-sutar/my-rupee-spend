import { ChevronLeft, ChevronRight } from 'lucide-react';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function IntimacyCalendar({
  month,
  year,
  days = [],
  selectedDate = '',
  onSelectDate,
  onPrevMonth,
  onNextMonth,
}) {
  const daysInMonth = new Date(year, month, 0).getDate();
  const firstDayOfWeek = new Date(year, month - 1, 1).getDay();

  const dayMap = new Map(days.map((d) => [d.date, d]));

  const cells = [];
  for (let i = 0; i < firstDayOfWeek; i += 1) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    const dateKey = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    cells.push({
      day,
      dateKey,
      entry: dayMap.get(dateKey) || null,
    });
  }

  return (
    <div className="sw-card p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onPrevMonth}
          aria-label="Previous month"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-sw-border bg-sw-bg text-sw-muted transition hover:border-sw-primary/50 hover:text-sw-text"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <h3 className="text-sm font-semibold text-sw-text sm:text-base">
          {MONTH_NAMES[month - 1]} {year}
        </h3>

        <button
          type="button"
          onClick={onNextMonth}
          aria-label="Next month"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-sw-border bg-sw-bg text-sw-muted transition hover:border-sw-primary/50 hover:text-sw-text"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((wd) => (
          <div key={wd} className="py-1 text-[11px] font-medium text-sw-muted">
            {wd}
          </div>
        ))}

        {cells.map((cell, idx) => {
          if (!cell) {
            return <div key={`empty-${idx}`} className="h-10 sm:h-11" />;
          }
          const isSelected = selectedDate === cell.dateKey;
          const hasRecords = Boolean(cell.entry && cell.entry.count > 0);
          return (
            <button
              key={cell.dateKey}
              type="button"
              onClick={() => onSelectDate?.(isSelected ? '' : cell.dateKey)}
              aria-label={`${cell.dateKey}${hasRecords ? `, ${cell.entry.count} entry` : ''}`}
              className={`relative flex h-10 flex-col items-center justify-center rounded-xl text-xs font-medium transition sm:h-11 ${
                isSelected
                  ? 'bg-sw-primary text-white shadow-sm'
                  : hasRecords
                  ? 'bg-sw-accentSubtle/70 font-semibold text-sw-primary hover:bg-sw-accentSubtle'
                  : 'text-sw-text hover:bg-sw-bg'
              }`}
            >
              <span>{cell.day}</span>
              {hasRecords && (
                <span
                  className={`mt-0.5 h-1.5 w-1.5 rounded-full ${
                    isSelected ? 'bg-white' : 'bg-sw-primary'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-sw-border/70 pt-3 text-[11px] text-sw-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-sw-primary" />
          <span>Dates with entries</span>
        </span>
        <span>Details hidden on calendar</span>
      </div>
    </div>
  );
}
