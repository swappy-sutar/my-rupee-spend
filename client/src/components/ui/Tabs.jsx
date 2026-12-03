export function Tabs({ items, value, onChange, className = '' }) {
  return (
    <div
      className={`inline-flex flex-wrap items-center gap-1 rounded-xl border border-sw-border bg-sw-brandSoft p-1 ${className}`}
      style={{ backgroundColor: 'var(--surface-secondary)', borderColor: 'var(--border)' }}
    >
      {items.map((item) => {
        const active = value === item.value;
        return (
          <button
            key={item.value}
            type="button"
            onClick={() => onChange(item.value)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              active ? 'sw-pill-active' : 'text-sw-muted hover:bg-sw-accentSubtle hover:text-sw-text'
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
