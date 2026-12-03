export function PageHeader({ title, subtitle, actions = null }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-sw-text">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-sw-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
