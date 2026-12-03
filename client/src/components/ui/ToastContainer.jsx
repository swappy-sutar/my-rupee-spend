import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useToastStore } from '../../store/useToastStore';

const STYLES = {
  success: {
    Icon: CheckCircle2,
    classes: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  },
  error: {
    Icon: XCircle,
    classes: 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400',
  },
  warning: {
    Icon: AlertTriangle,
    classes: 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400',
  },
  info: {
    Icon: Info,
    classes: 'border-sw-brand/30 bg-sw-accentSubtle text-sw-primary',
  },
};

export function ToastContainer() {
  const { toasts, removeToast } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed right-4 top-16 z-[60] flex w-full max-w-xs flex-col gap-2">
      {toasts.map((toast) => {
        const { Icon, classes } = STYLES[toast.type] || STYLES.info;
        return (
          <div
            key={toast.id}
            className={`flex items-center justify-between gap-2 rounded-xl border bg-sw-surface px-3.5 py-2.5 text-xs font-medium shadow-lg backdrop-blur ${classes}`}
          >
            <div className="flex items-center gap-2">
              <Icon className="h-4 w-4 shrink-0" />
              <span className="text-sw-text">{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded p-0.5 text-sw-muted hover:text-sw-text"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
