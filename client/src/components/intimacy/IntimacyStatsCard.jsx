export function IntimacyStatsCard({ label, value, hint = '', icon: Icon }) {
  return (
    <div className="rm-card rm-card-interactive flex items-start justify-between gap-3 p-4">
      <div className="min-w-0">
        <p className="truncate text-[11px] font-medium sm:text-xs" style={{ color: 'var(--rm-muted)' }}>
          {label}
        </p>
        <p className="mt-1.5 text-xl font-bold tabular-nums sm:text-2xl" style={{ color: 'var(--rm-text)' }}>
          {value}
        </p>
        {hint && (
          <p className="mt-1 truncate text-[11px]" style={{ color: 'var(--rm-muted)' }}>
            {hint}
          </p>
        )}
      </div>
      {Icon && (
        <span
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
          style={{
            background: 'linear-gradient(135deg, rgba(244,114,182,0.18), rgba(196,181,253,0.16))',
            color: 'var(--rm-pink)',
          }}
        >
          <Icon className="h-4.5 w-4.5" />
        </span>
      )}
    </div>
  );
}
