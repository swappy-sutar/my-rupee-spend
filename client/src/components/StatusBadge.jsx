import { CheckCircle2, Loader2, AlertTriangle } from 'lucide-react';

const STATUS_STYLES = {
  connected: {
    classes: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30',
    Icon: CheckCircle2,
  },
  loading: {
    classes: 'bg-sw-brandSoft text-sw-primary border-sw-border',
    Icon: Loader2,
  },
  error: {
    classes: 'bg-rose-500/15 text-rose-500 border-rose-500/30',
    Icon: AlertTriangle,
  },
  idle: {
    classes: 'bg-sw-brandSoft text-sw-muted border-sw-border',
    Icon: Loader2,
  },
};

export function StatusBadge({ status = 'idle', label }) {
  const { classes, Icon } = STATUS_STYLES[status] || STATUS_STYLES.idle;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${classes}`}
    >
      <Icon className={`h-3.5 w-3.5 ${status === 'loading' ? 'animate-spin' : ''}`} />
      <span>{label}</span>
    </span>
  );
}
