import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useToastStore } from '../../store/useToastStore';

const VARIANT_STYLES = {
  success: {
    Icon: CheckCircle2,
    border: 'border-emerald-500/35',
    iconBg: 'bg-emerald-500/15 text-emerald-500 dark:text-emerald-400',
  },
  error: {
    Icon: AlertCircle,
    border: 'border-rose-500/35',
    iconBg: 'bg-rose-500/15 text-rose-500 dark:text-rose-400',
  },
  warning: {
    Icon: AlertTriangle,
    border: 'border-amber-500/35',
    iconBg: 'bg-amber-500/15 text-amber-500 dark:text-amber-400',
  },
  info: {
    Icon: Info,
    border: 'border-blue-500/35',
    iconBg: 'bg-blue-500/15 text-blue-500 dark:text-blue-400',
  },
};

export function ToastContainer() {
  const { toasts, removeToast } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed left-4 right-4 top-16 z-[110] mx-auto flex max-w-sm flex-col gap-2 sm:left-auto sm:right-4 sm:mx-0 sm:w-full"
    >
      {toasts.map((toast) => {
        const { Icon, border, iconBg } = VARIANT_STYLES[toast.type] || VARIANT_STYLES.info;
        const isAlert = toast.type === 'error' || toast.type === 'warning';

        return (
          <div
            key={toast.id}
            role={isAlert ? 'alert' : 'status'}
            className={`pointer-events-auto flex items-center justify-between gap-2.5 rounded-2xl border bg-sw-surface/95 px-3.5 py-2.5 text-xs font-medium shadow-xl backdrop-blur-md transition-all duration-200 ${border} ${
              toast.isExiting
                ? 'translate-y-[-6px] opacity-0'
                : 'animate-[rm-enter_0.22s_ease-out_both]'
            }`}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${iconBg}`}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="leading-snug text-sw-text">{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              aria-label="Dismiss notification"
              className="shrink-0 rounded-lg p-1 text-sw-muted transition hover:bg-sw-accentSubtle hover:text-sw-text"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
