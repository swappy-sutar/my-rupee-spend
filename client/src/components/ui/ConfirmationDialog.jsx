import { AlertTriangle, Loader2, X } from 'lucide-react';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';

export function ConfirmationDialog({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirm',
  isDestructive = true,
  isLoading = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 !mt-0 flex items-end justify-center bg-black/50 backdrop-blur-[2px] sm:items-center sm:p-4">
      <div className="fixed inset-0" onClick={onCancel} aria-hidden="true" />
      <div
        className="relative z-10 w-full rounded-t-2xl border border-sw-border bg-sw-surface p-5 shadow-2xl sm:max-w-md sm:rounded-2xl sm:p-6"
        style={{ backgroundColor: 'var(--surface)', color: 'var(--text-primary)' }}
      >
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-rose-500">
            <AlertTriangle className="h-5 w-5" />
            <h3 className="text-base font-semibold text-sw-text">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-sw-muted hover:bg-sw-accentSubtle hover:text-sw-text"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="text-sm text-sw-muted">{message}</p>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="sw-btn-secondary px-4 py-2 text-sm"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isLoading}
            onClick={onConfirm}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-medium text-white transition disabled:opacity-60 ${
              isDestructive ? 'bg-rose-600 hover:bg-rose-700' : 'sw-btn-primary'
            }`}
          >
            {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
