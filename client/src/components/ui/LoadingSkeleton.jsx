export function LoadingSkeleton({ variant = 'card', count = 3 }) {
  if (variant === 'list') {
    return (
      <div className="space-y-2.5">
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={i}
            className="flex animate-pulse items-center justify-between rounded-2xl border border-sw-border bg-sw-surface p-4"
          >
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-sw-accentSubtle" />
              <div className="space-y-2">
                <div className="h-3.5 w-28 rounded bg-sw-accentSubtle" />
                <div className="h-2.5 w-20 rounded bg-sw-accentSubtle/60" />
              </div>
            </div>
            <div className="h-4 w-16 rounded bg-sw-accentSubtle" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="animate-pulse rounded-2xl border border-sw-border bg-sw-surface p-4"
        >
          <div className="h-3 w-24 rounded bg-sw-accentSubtle" />
          <div className="mt-3 h-6 w-32 rounded bg-sw-accentSubtle" />
          <div className="mt-2 h-2.5 w-20 rounded bg-sw-accentSubtle/60" />
        </div>
      ))}
    </div>
  );
}
