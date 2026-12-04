import { ShieldCheck } from 'lucide-react';
import { PROTECTION_OPTIONS } from '../../constants/intimacyConstants';

export function ProtectionSelector({ value = [], onChange }) {
  const toggleOption = (optVal) => {
    const exists = value.includes(optVal);
    if (exists) {
      onChange(value.filter((v) => v !== optVal));
      return;
    }
    if (optVal === 'no_protection' || optVal === 'not_recorded') {
      onChange([optVal]);
      return;
    }
    const filtered = value.filter((v) => v !== 'no_protection' && v !== 'not_recorded');
    onChange([...filtered, optVal]);
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {PROTECTION_OPTIONS.map((opt) => {
          const active = value.includes(opt.value);
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => toggleOption(opt.value)}
              style={
                active
                  ? {
                      background:
                        'linear-gradient(135deg, rgba(219,39,119,0.22), rgba(147,51,234,0.22))',
                      borderColor: 'var(--rm-pink)',
                      color: 'var(--rm-text)',
                    }
                  : { borderColor: 'var(--rm-border)', color: 'var(--rm-muted)' }
              }
              className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition hover:opacity-90"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>
      <p className="text-[11px] text-sw-muted">
        Leave unselected or choose Not Recorded if you prefer not to log protection details.
      </p>
    </div>
  );
}
