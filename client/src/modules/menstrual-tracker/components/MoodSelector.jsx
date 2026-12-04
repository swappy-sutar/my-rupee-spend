import { Smile } from 'lucide-react';
import { MOOD_OPTIONS } from '../constants/menstrualConstants';

export function MoodSelector({ value = [], onChange }) {
  const toggleMood = (moodVal) => {
    if (value.includes(moodVal)) {
      onChange(value.filter((m) => m !== moodVal));
    } else {
      onChange([...value, moodVal]);
    }
  };

  return (
    <div className="flex flex-wrap gap-2">
      {MOOD_OPTIONS.map((opt) => {
        const active = value.includes(opt.value);
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => toggleMood(opt.value)}
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all"
            style={{
              borderColor: active ? opt.color : 'var(--mc-border)',
              backgroundColor: active ? 'var(--mc-lavender)' : 'var(--mc-surface)',
              color: active ? 'var(--mc-text)' : 'var(--mc-muted)',
              boxShadow: active ? `0 0 0 1px ${opt.color}` : 'none',
            }}
          >
            <Smile className="h-3.5 w-3.5" style={{ color: opt.color }} />
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
