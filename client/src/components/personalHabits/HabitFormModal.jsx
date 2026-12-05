import { Eye, EyeOff, Loader2, Star, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { HABIT_MOODS, HABIT_TIMES, HABIT_USED_ITEMS } from '../../constants/personalHabitConstants';
import { useAuthStore } from '../../store/useAuthStore';
import { dateInputToUtcIso, toDateInputValue } from '../../utils/dateUtils';
import { BottomSheet } from '../ui/BottomSheet';
import { Button } from '../ui/Button';

export function HabitFormModal({ isOpen, onClose, onSubmit, initialRecord = null, partner = null }) {
  const userTimezone = useAuthStore((s) => s.user?.timezone || 'Asia/Kolkata');
  const isEditing = Boolean(initialRecord);
  const [recordDate, setRecordDate] = useState(() => toDateInputValue(null, userTimezone));
  const [timeOfDay, setTimeOfDay] = useState('night');
  const [mood, setMood] = useState('relaxed');
  const [satisfactionRating, setSatisfactionRating] = useState(4);
  const [durationMinutes, setDurationMinutes] = useState('');
  const [usedItems, setUsedItems] = useState([]);
  const [notes, setNotes] = useState('');
  const [visibility, setVisibility] = useState('shared');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (initialRecord) {
      setRecordDate(toDateInputValue(initialRecord.recordDate || new Date(), userTimezone));
      setTimeOfDay(initialRecord.timeOfDay || 'night');
      setMood(initialRecord.mood || 'relaxed');
      setSatisfactionRating(initialRecord.satisfactionRating || 4);
      setDurationMinutes(
        initialRecord.durationMinutes ? String(initialRecord.durationMinutes) : ''
      );
      setUsedItems(Array.isArray(initialRecord.usedItems) ? initialRecord.usedItems : []);
      setNotes(initialRecord.notes || '');
      setVisibility(initialRecord.visibility || 'shared');
    } else {
      setRecordDate(toDateInputValue(null, userTimezone));
      setTimeOfDay('night');
      setMood('relaxed');
      setSatisfactionRating(4);
      setDurationMinutes('');
      setUsedItems([]);
      setNotes('');
      setVisibility('shared');
    }
  }, [isOpen, initialRecord, userTimezone]);

  const toggleUsedItem = (val) => {
    setUsedItems((prev) =>
      prev.includes(val) ? prev.filter((item) => item !== val) : [...prev, val]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await onSubmit({
        recordDate: dateInputToUtcIso(recordDate),
        timeOfDay,
        mood,
        satisfactionRating: Number(satisfactionRating),
        durationMinutes: durationMinutes ? Number(durationMinutes) : null,
        usedItems,
        notes: notes.trim() || null,
        visibility,
      });
      onClose();
    } catch {
      // toast handled in store
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Solo Session 🔥' : 'Log Naughty Session 🔥'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-sw-text">Date</label>
            <input
              type="date"
              required
              value={recordDate}
              onChange={(e) => setRecordDate(e.target.value)}
              className="sw-input w-full py-2 text-xs sm:text-sm"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-sw-text">
              Duration (minutes, optional)
            </label>
            <input
              type="number"
              min="1"
              max="240"
              placeholder="e.g. 15"
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              className="sw-input w-full py-2 text-xs sm:text-sm"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-sw-text">Time of Day</label>
          <div className="grid grid-cols-4 gap-2">
            {HABIT_TIMES.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => setTimeOfDay(t.value)}
                className={`rounded-xl border px-2 py-2 text-xs font-medium transition ${
                  timeOfDay === t.value
                    ? 'border-sw-primary bg-sw-primary/15 text-sw-primary'
                    : 'border-sw-border bg-sw-bg text-sw-muted hover:text-sw-text'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-sw-text">Mood</label>
          <div className="flex flex-wrap gap-2">
            {HABIT_MOODS.map((m) => (
              <button
                key={m.value}
                type="button"
                onClick={() => setMood(m.value)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                  mood === m.value
                    ? 'border-sw-primary bg-sw-primary text-white'
                    : 'border-sw-border bg-sw-bg text-sw-muted hover:text-sw-text'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-sw-text">
            What You Used <span className="text-sw-muted">(multi-select)</span>
          </label>
          <div className="flex flex-wrap gap-2">
            {HABIT_USED_ITEMS.map((item) => {
              const selected = usedItems.includes(item.value);
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => toggleUsedItem(item.value)}
                  style={
                    selected
                      ? { background: 'linear-gradient(135deg, #DB2777 0%, #9333EA 100%)' }
                      : undefined
                  }
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                    selected
                      ? 'border-pink-400/50 text-white shadow-sm'
                      : 'border-sw-border bg-sw-bg text-sw-muted hover:text-sw-text'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-sw-text">
            Satisfaction ({satisfactionRating}/5)
          </label>
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setSatisfactionRating(star)}
                className="rounded-lg p-1 transition hover:scale-110"
                aria-label={`Rate ${star} out of 5`}
              >
                <Star
                  className={`h-6 w-6 ${
                    star <= satisfactionRating
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-sw-muted/40'
                  }`}
                />
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-sw-text">Visibility</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setVisibility('shared')}
              className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                visibility === 'shared'
                  ? 'border-sw-primary bg-sw-primary/15 text-sw-primary'
                  : 'border-sw-border bg-sw-bg text-sw-muted hover:text-sw-text'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>{partner ? `Share with ${partner.name}` : 'Shared with Partner'}</span>
            </button>
            <button
              type="button"
              onClick={() => setVisibility('private')}
              className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                visibility === 'private'
                  ? 'border-sw-primary bg-sw-primary/15 text-sw-primary'
                  : 'border-sw-border bg-sw-bg text-sw-muted hover:text-sw-text'
              }`}
            >
              {visibility === 'private' ? (
                <EyeOff className="h-3.5 w-3.5" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
              <span>Private Only</span>
            </button>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-sw-text">
            Notes (optional, encrypted)
          </label>
          <textarea
            rows={2}
            maxLength={1000}
            placeholder="Any private thought or note..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="sw-input w-full py-2 text-xs sm:text-sm"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <button
            type="submit"
            disabled={isSubmitting}
            style={{ background: 'linear-gradient(135deg, #DB2777 0%, #9333EA 100%)' }}
            className="inline-flex items-center justify-center gap-2 rounded-full px-5 py-2 text-xs font-semibold text-white shadow-md shadow-pink-500/25 transition hover:opacity-95 disabled:opacity-60"
          >
            {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{isSubmitting ? 'Saving...' : isEditing ? 'Update Record' : 'Save Record'}</span>
          </button>
        </div>
      </form>
    </BottomSheet>
  );
}
