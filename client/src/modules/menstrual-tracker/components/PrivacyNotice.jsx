import { Info, Lock, ShieldCheck } from 'lucide-react';

export function PrivacyNotice({
  disclaimer = 'Cycle predictions, fertile windows, and ovulation estimates are informational approximations only and must not be used to prevent pregnancy or diagnose medical conditions.',
  compact = false,
}) {
  return (
    <div
      className="mc-card flex items-start gap-3 px-4 py-3 text-xs"
      style={{
        background: 'var(--mc-lavender)',
        borderColor: 'var(--mc-border)',
      }}
    >
      <span
        className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl"
        style={{ backgroundColor: 'rgba(139, 92, 246, 0.16)', color: 'var(--mc-primary)' }}
      >
        {compact ? <Lock className="h-3.5 w-3.5" /> : <ShieldCheck className="h-4 w-4" />}
      </span>
      <div className="space-y-1">
        <p className="font-semibold" style={{ color: 'var(--mc-text)' }}>
          100% Private to You
        </p>
        <p className="leading-relaxed" style={{ color: 'var(--mc-muted)' }}>
          Your menstrual logs, notes, and symptoms are encrypted at rest and never shared with partners,
          Intimacy Tracker, Shared Trips, or notifications.
        </p>
        {!compact && (
          <p className="flex items-start gap-1.5 pt-0.5 leading-relaxed" style={{ color: 'var(--mc-muted)' }}>
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: 'var(--mc-pink)' }} />
            <span>{disclaimer}</span>
          </p>
        )}
      </div>
    </div>
  );
}
