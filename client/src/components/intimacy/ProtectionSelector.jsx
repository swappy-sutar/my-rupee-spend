import { ChevronDown, ChevronUp, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { PROTECTION_OPTIONS } from '../../constants/intimacyConstants';

const PRIMARY_PROTECTION_VALUES = new Set([
  'condom',
  'female_condom',
  'birth_control_pills',
  'withdrawal',
  'no_protection',
  'not_recorded',
]);

export function ProtectionSelector({ value = [], onChange }) {
  const [showAll, setShowAll] = useState(false);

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

  const secondaryCount = PROTECTION_OPTIONS.filter(
    (opt) => !PRIMARY_PROTECTION_VALUES.has(opt.value)
  ).length;

  const visibleOptions = showAll
    ? PROTECTION_OPTIONS
    : PROTECTION_OPTIONS.filter(
        (opt) => PRIMARY_PROTECTION_VALUES.has(opt.value) || value.includes(opt.value)
      );

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap gap-1.5">
        {visibleOptions.map((opt) => {
          const active = value.includes(opt.value);
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => toggleOption(opt.value)}
              className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-medium transition-all sm:px-3"
              style={{
                borderColor: active ? 'rgba(244, 114, 182, 0.7)' : 'var(--rm-border)',
                background: active
                  ? 'linear-gradient(135deg, rgba(244, 114, 182, 0.2), rgba(112, 29, 67, 0.4))'
                  : 'var(--rm-surface)',
                color: active ? 'var(--rm-pink)' : 'var(--rm-text)',
                boxShadow: active ? '0 0 12px rgba(244, 114, 182, 0.2)' : 'none',
              }}
            >
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              {opt.label}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setShowAll((prev) => !prev)}
          className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all"
          style={{
            borderColor: 'var(--rm-border)',
            background: 'var(--rm-surface)',
            color: 'var(--rm-lavender)',
          }}
        >
          {showAll ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              Show fewer options
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              More options ({secondaryCount})
            </>
          )}
        </button>

        {value.length > 0 && (
          <span className="text-[11px] font-medium" style={{ color: 'var(--rm-pink)' }}>
            {value.length} selected
          </span>
        )}
      </div>

      <p className="text-[11px] leading-relaxed" style={{ color: 'var(--rm-muted)' }}>
        Leave unselected or choose Not Recorded if you prefer not to log protection details.
      </p>
    </div>
  );
}
