import { Calendar, Clock, Edit3, Lock, Sparkles, Star, Trash2, Users } from 'lucide-react';
import { HABIT_MOODS, HABIT_TIMES, HABIT_USED_ITEMS } from '../../constants/personalHabitConstants';
import { formatUtcToTimezone } from '../../utils/dateUtils';
import { BottomSheet } from '../ui/BottomSheet';
import { Button } from '../ui/Button';

function getMoodLabel(value) {
  return HABIT_MOODS.find((m) => m.value === value)?.label || value;
}

function getTimeLabel(value) {
  return HABIT_TIMES.find((t) => t.value === value)?.label || value;
}

function getUsedLabel(value) {
  return HABIT_USED_ITEMS.find((u) => u.value === value)?.label || value;
}

export function HabitDetailBottomSheet({ record, onClose, onEdit, onDelete }) {
  if (!record) return null;

  return (
    <BottomSheet
      isOpen={Boolean(record)}
      onClose={onClose}
      title="Session Details 🔥"
    >
      <div className="space-y-4">
        {/* Owner + Visibility Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-pink-500/25 bg-gradient-to-r from-pink-500/10 via-fuchsia-500/10 to-purple-500/10 p-3.5">
          <div className="flex items-center gap-2.5">
            <span
              style={
                record.isOwner
                  ? { background: 'linear-gradient(135deg, #8B5CF6 0%, #EC4899 100%)' }
                  : { background: 'linear-gradient(135deg, #EC4899 0%, #F43F5E 100%)' }
              }
              className="flex h-9 w-9 items-center justify-center rounded-xl text-xs font-bold text-white shadow-sm"
            >
              {(record.isOwner ? 'Y' : record.ownerName?.[0] || 'P').toUpperCase()}
            </span>
            <div>
              <p className="text-sm font-semibold text-sw-text">
                {record.isOwner ? 'Your Session' : `${record.ownerName}'s Session`}
              </p>
              <p className="text-[11px] text-sw-muted">
                {formatUtcToTimezone(record.recordDate)}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 rounded-full border border-pink-500/25 bg-sw-surface px-2.5 py-1 text-[11px] font-medium text-sw-text">
            {record.visibility === 'private' ? (
              <>
                <Lock className="h-3 w-3 text-sw-muted" />
                Private Only
              </>
            ) : (
              <>
                <Users className="h-3 w-3 text-pink-400" />
                Shared
              </>
            )}
          </span>
        </div>

        {/* Mood & Time Grid */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-sw-border bg-sw-bg/70 p-3">
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-sw-muted">
              <Sparkles className="h-3.5 w-3.5 text-pink-400" />
              Mood
            </p>
            <p className="mt-1 text-sm font-semibold text-sw-text">
              {getMoodLabel(record.mood)}
            </p>
          </div>

          <div className="rounded-2xl border border-sw-border bg-sw-bg/70 p-3">
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-sw-muted">
              <Clock className="h-3.5 w-3.5 text-violet-400" />
              Time of Day
            </p>
            <p className="mt-1 text-sm font-semibold text-sw-text">
              {getTimeLabel(record.timeOfDay)}
            </p>
          </div>

          <div className="rounded-2xl border border-sw-border bg-sw-bg/70 p-3">
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-sw-muted">
              <Calendar className="h-3.5 w-3.5 text-pink-400" />
              Date
            </p>
            <p className="mt-1 text-sm font-semibold text-sw-text">
              {formatUtcToTimezone(record.recordDate)}
            </p>
          </div>

          <div className="rounded-2xl border border-sw-border bg-sw-bg/70 p-3">
            <p className="text-[11px] font-medium text-sw-muted">Duration</p>
            <p className="mt-1 text-sm font-semibold text-sw-text">
              {record.durationMinutes ? `${record.durationMinutes} min` : 'Not specified'}
            </p>
          </div>
        </div>

        {/* Satisfaction Rating */}
        <div className="rounded-2xl border border-sw-border bg-sw-bg/70 p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-sw-muted">Satisfaction</span>
            <span className="text-xs font-semibold text-amber-400">
              {record.satisfactionRating} / 5
            </span>
          </div>
          <div className="mt-2 flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`h-5 w-5 ${
                  star <= record.satisfactionRating
                    ? 'fill-amber-400 text-amber-400'
                    : 'text-sw-muted/30'
                }`}
              />
            ))}
          </div>
        </div>

        {/* What Was Used */}
        {Array.isArray(record.usedItems) && record.usedItems.length > 0 && (
          <div className="rounded-2xl border border-sw-border bg-sw-bg/70 p-3.5">
            <p className="text-[11px] font-medium text-sw-muted">What Was Used</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {record.usedItems.map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-pink-500/30 bg-pink-500/15 px-2.5 py-1 text-xs font-medium text-sw-text"
                >
                  {getUsedLabel(item)}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Notes */}
        <div className="rounded-2xl border border-sw-border bg-sw-bg/70 p-3.5">
          <p className="text-[11px] font-medium text-sw-muted">Private Notes</p>
          <p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed text-sw-text">
            {record.notes || 'No notes added for this session.'}
          </p>
        </div>

        {/* Actions (Owner Only) */}
        {record.isOwner && (
          <div className="flex items-center gap-2.5 pt-1">
            <Button
              type="button"
              variant="secondary"
              className="flex-1"
              onClick={() => {
                onClose();
                onEdit(record);
              }}
            >
              <Edit3 className="mr-1.5 h-3.5 w-3.5" />
              Edit
            </Button>
            <Button
              type="button"
              variant="danger"
              className="flex-1"
              onClick={() => {
                onClose();
                onDelete(record);
              }}
            >
              <Trash2 className="mr-1.5 h-3.5 w-3.5" />
              Delete
            </Button>
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
