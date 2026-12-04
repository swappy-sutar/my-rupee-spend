import { Plus, Sparkles, X } from 'lucide-react';
import { useState } from 'react';

const MOOD_PRESETS = [
  'Playful',
  'Passionate',
  'Slow & Sweet',
  'Spontaneous',
  'Late Night',
  'Romantic',
];

export function MoodSelector({ tags = [], onChange }) {
  const [customTag, setCustomTag] = useState('');

  const toggleMood = (mood) => {
    if (tags.includes(mood)) {
      onChange(tags.filter((t) => t !== mood));
    } else if (tags.length < 12) {
      onChange([...tags, mood]);
    }
  };

  const addCustomTag = () => {
    const clean = customTag.trim();
    if (!clean) return;
    if (!tags.includes(clean) && tags.length < 12) {
      onChange([...tags, clean]);
    }
    setCustomTag('');
  };

  const customTags = tags.filter((t) => !MOOD_PRESETS.includes(t));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {MOOD_PRESETS.map((mood) => {
          const active = tags.includes(mood);
          return (
            <button
              key={mood}
              type="button"
              onClick={() => toggleMood(mood)}
              style={
                active
                  ? {
                      background: 'linear-gradient(135deg, rgba(219,39,119,0.22), rgba(147,51,234,0.22))',
                      borderColor: 'var(--rm-pink)',
                      color: 'var(--rm-text)',
                    }
                  : { borderColor: 'var(--rm-border)', color: 'var(--rm-muted)' }
              }
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition hover:opacity-90"
            >
              <Sparkles className="h-3 w-3" style={{ color: active ? 'var(--rm-pink)' : undefined }} />
              <span>{mood}</span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2">
        <input
          type="text"
          value={customTag}
          onChange={(e) => setCustomTag(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addCustomTag();
            }
          }}
          placeholder="Add your own mood or tag..."
          maxLength={40}
          className="sw-input flex-1 py-2 text-xs"
        />
        <button
          type="button"
          onClick={addCustomTag}
          className="sw-btn-secondary inline-flex shrink-0 items-center gap-1 px-3 py-2 text-xs"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add</span>
        </button>
      </div>

      {customTags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {customTags.map((t) => (
            <span
              key={t}
              className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs"
              style={{
                borderColor: 'var(--rm-pink)',
                backgroundColor: 'rgba(244, 114, 182, 0.12)',
                color: 'var(--rm-text)',
              }}
            >
              <span>#{t}</span>
              <button
                type="button"
                onClick={() => onChange(tags.filter((x) => x !== t))}
                aria-label={`Remove ${t}`}
                className="rounded-full p-0.5 hover:opacity-75"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
