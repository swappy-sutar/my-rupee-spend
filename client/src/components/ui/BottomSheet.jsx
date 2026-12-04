import { X } from 'lucide-react';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';

export function BottomSheet({
  isOpen,
  title,
  subtitle = '',
  onClose,
  children,
  maxWidth = 'sm:max-w-xl',
  className = '',
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 !mt-0 flex items-end justify-center bg-black/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div
        className={`relative z-10 max-h-[92vh] w-full overflow-y-auto overscroll-contain rounded-t-3xl border border-sw-border bg-sw-surface px-5 py-5 shadow-2xl sm:rounded-3xl sm:p-6 ${maxWidth} ${className}`}
        style={{ backgroundColor: 'var(--surface)', color: 'var(--text-primary)' }}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-sw-border sm:hidden" />
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-sw-text">{title}</h3>
            {subtitle && <p className="text-xs text-sw-muted">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-xl p-1.5 text-sw-muted transition hover:bg-sw-accentSubtle hover:text-sw-text"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}
