export function EmptyState({ icon: Icon, title, description, action = null }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-sw-border bg-sw-surface px-4 py-12 text-center">
      {Icon && (
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sw-accentSubtle text-sw-primary">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <h3 className="mt-3 text-sm font-semibold text-sw-text">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-xs text-sw-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
