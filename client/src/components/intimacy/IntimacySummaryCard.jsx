export function IntimacySummaryCard({ label, value, hint = '', icon: Icon }) {
  return (
    <div className="sw-card flex items-start justify-between gap-3 p-4 transition hover:border-sw-primary/40">
      <div className="min-w-0">
        <p className="truncate text-[11px] font-medium text-sw-muted sm:text-xs">{label}</p>
        <p className="mt-1.5 text-xl font-bold tabular-nums text-sw-text sm:text-2xl">{value}</p>
        {hint && <p className="mt-1 truncate text-[11px] text-sw-muted">{hint}</p>}
      </div>
      {Icon && (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sw-accentSubtle text-sw-primary">
          <Icon className="h-4.5 w-4.5" />
        </span>
      )}
    </div>
  );
}
