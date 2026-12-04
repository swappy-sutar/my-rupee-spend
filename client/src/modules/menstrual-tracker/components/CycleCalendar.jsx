import { ChevronLeft, ChevronRight, Droplets, Sparkles } from 'lucide-react';
import { formatMonthYear } from '../utils/cycleUtils';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function CycleCalendar({
  month,
  year,
  days = [],
  selectedDate = '',
  onSelectDate,
  onPrevMonth,
  onNextMonth,
}) {
  const firstDayOfWeek = new Date(year, month - 1, 1).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();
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
      info: dayMap.get(dateKey) || null,
    });
  }

  return (
    <div className="mc-card p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onPrevMonth}
          aria-label="Previous month"
          className="flex h-9 w-9 items-center justify-center rounded-xl border transition hover:opacity-80"
          style={{
            borderColor: 'var(--mc-border)',
            backgroundColor: 'var(--mc-lavender)',
            color: 'var(--mc-text)',
          }}
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <h3 className="text-sm font-bold sm:text-base" style={{ color: 'var(--mc-text)' }}>
          {formatMonthYear(year, month)}
        </h3>

        <button
          type="button"
          onClick={onNextMonth}
          aria-label="Next month"
          className="flex h-9 w-9 items-center justify-center rounded-xl border transition hover:opacity-80"
          style={{
            borderColor: 'var(--mc-border)',
            backgroundColor: 'var(--mc-lavender)',
            color: 'var(--mc-text)',
          }}
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div
        key={`${year}-${month}`}
        className="grid animate-[rm-enter_0.2s_ease-out] grid-cols-7 gap-1.5 text-center"
      >
        {WEEKDAYS.map((wd) => (
          <div
            key={wd}
            className="py-1 text-[11px] font-semibold uppercase tracking-wide"
            style={{ color: 'var(--mc-muted)' }}
          >
            {wd}
          </div>
        ))}

        {cells.map((cell, idx) => {
          if (!cell) {
            return <div key={`empty-${idx}`} className="h-11 sm:h-12" />;
          }

          const info = cell.info || {};
          const isSelected = selectedDate === cell.dateKey;
          const isActual = Boolean(info.isActualPeriod);
          const isPredicted = Boolean(info.isPredictedPeriod);
          const isFertile = Boolean(info.isEstimatedFertile);
          const isOvulation = Boolean(info.isEstimatedOvulation);
          const isSafeDay = Boolean(info.isEstimatedSafeDay);
          const hasSymptoms = Boolean(info.hasSymptoms);

          let cellStyle = {
            border: info.isToday ? '1px solid var(--mc-primary)' : '1px solid transparent',
            backgroundColor: 'transparent',
            color: 'var(--mc-text)',
          };

          if (isActual) {
            cellStyle = {
              background: 'linear-gradient(135deg, #FB7185 0%, #EC4899 100%)',
              color: '#ffffff',
              border: '1px solid rgba(251, 113, 133, 0.7)',
            };
          } else if (isPredicted) {
            cellStyle = {
              backgroundColor: 'rgba(251, 113, 133, 0.14)',
              border: '1.5px dashed #FB7185',
              color: 'var(--mc-text)',
            };
          } else if (isOvulation) {
            cellStyle = {
              backgroundColor: 'rgba(244, 114, 182, 0.22)',
              border: '1.5px solid #F472B6',
              color: 'var(--mc-text)',
            };
          } else if (isFertile) {
            cellStyle = {
              backgroundColor: 'rgba(139, 92, 246, 0.14)',
              border: '1px solid rgba(139, 92, 246, 0.3)',
              color: 'var(--mc-text)',
            };
          } else if (isSafeDay) {
            cellStyle = {
              backgroundColor: 'rgba(16, 185, 129, 0.13)',
              border: '1px solid rgba(16, 185, 129, 0.34)',
              color: 'var(--mc-text)',
            };
          }

          if (isSelected) {
            cellStyle = {
              ...cellStyle,
              boxShadow: '0 0 0 2px var(--mc-surface), 0 0 0 4px #8B5CF6',
            };
          }

          return (
            <button
              key={cell.dateKey}
              type="button"
              onClick={() => onSelectDate?.(cell.dateKey)}
              aria-label={`Select ${cell.dateKey}`}
              style={cellStyle}
              className="relative flex h-11 flex-col items-center justify-center rounded-xl text-xs font-semibold transition-transform hover:scale-[1.03] sm:h-12 sm:text-sm"
            >
              <span>{cell.day}</span>
              <span className="mt-0.5 flex items-center gap-0.5">
                {isActual && <Droplets className="h-2.5 w-2.5 opacity-90" />}
                {!isActual && isOvulation && (
                  <Sparkles className="h-2.5 w-2.5 text-pink-500" />
                )}
                {hasSymptoms && (
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{
                      backgroundColor: isActual ? '#ffffff' : 'var(--mc-primary)',
                    }}
                  />
                )}
              </span>
            </button>
          );
        })}
      </div>

      <div
        className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-3 text-[11px]"
        style={{ borderColor: 'var(--mc-border)', color: 'var(--mc-muted)' }}
      >
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-3 w-3 rounded-full"
            style={{ background: 'linear-gradient(135deg, #FB7185, #EC4899)' }}
          />
          Period Days
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-3 w-3 rounded-full border border-dashed"
            style={{ borderColor: '#FB7185', backgroundColor: 'rgba(251, 113, 133, 0.14)' }}
          />
          Expected Period (Est.)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-3 w-3 rounded-full border"
            style={{
              borderColor: 'rgba(139, 92, 246, 0.4)',
              backgroundColor: 'rgba(139, 92, 246, 0.16)',
            }}
          />
          High Fertility Days (Est.)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-3 w-3 rounded-full border-2"
            style={{ borderColor: '#F472B6', backgroundColor: 'rgba(244, 114, 182, 0.22)' }}
          />
          Egg Release / Ovulation (Est.)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-3 w-3 rounded-full border"
            style={{
              borderColor: 'rgba(16, 185, 129, 0.45)',
              backgroundColor: 'rgba(16, 185, 129, 0.16)',
            }}
          />
          Safer / Lower-Risk Days (Est.)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-3 w-3 rounded-full ring-2 ring-[#8B5CF6]"
            style={{ backgroundColor: 'var(--mc-surface)' }}
          />
          Selected Date
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: 'var(--mc-primary)' }}
          />
          Symptoms Logged
        </span>
      </div>
    </div>
  );
}
