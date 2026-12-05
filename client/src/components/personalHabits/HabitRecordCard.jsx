import { Calendar, ChevronRight, Lock, Star } from 'lucide-react';
import { HABIT_MOODS, HABIT_TIMES, HABIT_USED_ITEMS } from '../../constants/personalHabitConstants';
import { formatUtcToTimezone } from '../../utils/dateUtils';

function getMoodLabel(value) {
  return HABIT_MOODS.find((m) => m.value === value)?.label || value;
}

function getTimeLabel(value) {
  return HABIT_TIMES.find((t) => t.value === value)?.label || value;
}

function getUsedLabel(value) {
  return HABIT_USED_ITEMS.find((u) => u.value === value)?.label || value;
}

export function HabitRecordCard({ record, onClick }) {
  return (
    <button
      type="button"
      onClick={() => onClick(record)}
      className="rm-card group flex w-full items-center justify-between gap-3 border-pink-500/20 bg-gradient-to-br from-sw-surface/95 via-sw-surface/90 to-pink-500/5 p-4 text-left transition hover:border-pink-500/45 hover:shadow-md hover:shadow-pink-500/10"
    >
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            style={
              record.isOwner
                ? { background: 'linear-gradient(135deg, #8B5CF6 0%, #EC4899 100%)' }
                : { background: 'linear-gradient(135deg, #EC4899 0%, #F43F5E 100%)' }
            }
            className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-sm"
          >
            {record.isOwner ? 'You' : record.ownerName}
          </span>

          <span className="rounded-full border border-pink-500/25 bg-pink-500/10 px-2.5 py-0.5 text-[11px] font-medium text-sw-text">
            {getMoodLabel(record.mood)}
          </span>

          <span className="text-[11px] font-medium text-sw-muted">
            {getTimeLabel(record.timeOfDay)}
          </span>

          {record.visibility === 'private' && (
            <span className="inline-flex items-center gap-1 rounded-full border border-sw-border bg-sw-bg px-2 py-0.5 text-[10px] text-sw-muted">
              <Lock className="h-2.5 w-2.5" />
              Private
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-sw-muted">
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5 text-pink-400" />
            {formatUtcToTimezone(record.recordDate)}
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-amber-400">
            <Star className="h-3.5 w-3.5 fill-amber-400" />
            {record.satisfactionRating}/5
          </span>
          {record.durationMinutes ? (
            <span className="rounded-md bg-sw-bg/80 px-2 py-0.5 text-[11px] font-medium text-sw-text/80">
              {record.durationMinutes} min
            </span>
          ) : null}
        </div>

        {Array.isArray(record.usedItems) && record.usedItems.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {record.usedItems.map((item) => (
              <span
                key={item}
                className="rounded-full border border-purple-500/20 bg-purple-500/10 px-2 py-0.5 text-[10px] font-medium text-purple-200"
              >
                {getUsedLabel(item)}
              </span>
            ))}
          </div>
        )}

        {record.notes && (
          <p className="truncate text-xs text-sw-text/80">{record.notes}</p>
        )}
      </div>

      <ChevronRight className="h-4 w-4 shrink-0 text-sw-muted transition group-hover:translate-x-0.5 group-hover:text-pink-400" />
    </button>
  );
}
