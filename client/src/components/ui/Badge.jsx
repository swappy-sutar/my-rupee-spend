const BADGE_VARIANTS = {
  purple: 'bg-sw-accentSubtle text-sw-primary',
  success: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  warning: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  danger: 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
  info: 'bg-sky-500/15 text-sky-600 dark:text-sky-400',
  neutral: 'bg-sw-brandSoft text-sw-muted border border-sw-border',
};

export function Badge({ variant = 'purple', className = '', children }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
        BADGE_VARIANTS[variant] || BADGE_VARIANTS.purple
      } ${className}`}
    >
      {children}
    </span>
  );
}
