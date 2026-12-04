import { Droplets } from 'lucide-react';
import { DAILY_FLOW_OPTIONS, FLOW_OPTIONS } from '../constants/menstrualConstants';

export function FlowSelector({ value = null, onChange, includeNoFlow = false }) {
  const options = includeNoFlow ? DAILY_FLOW_OPTIONS : FLOW_OPTIONS;

  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(active ? null : opt.value)}
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all"
            style={{
              borderColor: active ? opt.color : 'var(--mc-border)',
              backgroundColor: active ? 'var(--mc-lavender)' : 'var(--mc-surface)',
              color: active ? 'var(--mc-text)' : 'var(--mc-muted)',
              boxShadow: active ? `0 0 0 1px ${opt.color}` : 'none',
            }}
          >
            <Droplets className="h-3.5 w-3.5" style={{ color: opt.color }} />
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
