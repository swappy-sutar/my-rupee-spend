import { ChevronLeft, ChevronRight, Flame } from 'lucide-react';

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

export function RomanticCalendar({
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
    <div className="rm-card p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onPrevMonth}
          aria-label="Previous month"
          style={{ borderColor: 'var(--rm-border)', color: 'var(--rm-muted)' }}
          className="flex h-9 w-9 items-center justify-center rounded-xl border bg-black/10 transition hover:opacity-80"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <h3 className="text-sm font-semibold sm:text-base" style={{ color: 'var(--rm-text)' }}>
          {MONTH_NAMES[month - 1]} {year}
        </h3>

        <button
          type="button"
          onClick={onNextMonth}
          aria-label="Next month"
          style={{ borderColor: 'var(--rm-border)', color: 'var(--rm-muted)' }}
          className="flex h-9 w-9 items-center justify-center rounded-xl border bg-black/10 transition hover:opacity-80"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div
        key={`${year}-${month}`}
        className="grid animate-[rm-enter_0.22s_ease-out] grid-cols-7 gap-1 text-center"
      >
        {WEEKDAYS.map((wd) => (
          <div key={wd} className="py-1 text-[11px] font-medium" style={{ color: 'var(--rm-muted)' }}>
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
              style={
                isSelected
                  ? {
                      background: 'linear-gradient(135deg, #701D43 0%, #DB2777 100%)',
                      color: '#ffffff',
                    }
                  : hasRecords
                  ? {
                      backgroundColor: 'rgba(244, 114, 182, 0.14)',
                      color: 'var(--rm-pink)',
                    }
                  : { color: 'var(--rm-text)' }
              }
              className="relative flex h-10 flex-col items-center justify-center rounded-xl text-xs font-medium transition hover:scale-[1.03] sm:h-11"
            >
              <span>{cell.day}</span>
              {hasRecords && (
                <Flame
                  className={`mt-0.5 h-3 w-3 fill-current ${
                    isSelected ? 'text-white' : 'text-rose-400'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      <div
        className="mt-3 flex items-center justify-between border-t pt-3 text-[11px]"
        style={{ borderColor: 'var(--rm-border)', color: 'var(--rm-muted)' }}
      >
        <span className="inline-flex items-center gap-1.5">
          <Flame className="h-3.5 w-3.5 fill-current text-rose-400" />
          <span>Special dates</span>
        </span>
        <span>Details stay sealed</span>
      </div>
    </div>
  );
}
