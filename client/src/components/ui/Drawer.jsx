import { X } from 'lucide-react';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';

export function Drawer({
  isOpen,
  title,
  onClose,
  children,
  footer = null,
  keepNavigationVisible = false,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const containerClasses =
    'fixed inset-0 z-50 !mt-0 flex items-end justify-center bg-black/50 p-0 backdrop-blur-[2px] lg:items-stretch lg:justify-end';

  return createPortal(
    <div className={containerClasses} data-keep-nav={keepNavigationVisible ? 'true' : undefined}>
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <aside
        className="relative z-10 flex max-h-[90vh] w-full flex-col rounded-t-3xl border border-sw-border bg-sw-surface shadow-2xl lg:h-full lg:max-h-none lg:max-w-md lg:rounded-none lg:border-y-0 lg:border-r-0 lg:border-l"
        style={{ backgroundColor: 'var(--surface)', color: 'var(--text-primary)' }}
      >
        <div className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-sw-border lg:hidden" />
        <div className="flex items-center justify-between border-b border-sw-border px-5 py-4">
          <h3 className="text-base font-semibold text-sw-text">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="rounded-xl p-1.5 text-sw-muted hover:bg-sw-accentSubtle hover:text-sw-text"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-5">{children}</div>

        {footer && <div className="border-t border-sw-border p-4">{footer}</div>}
      </aside>
    </div>,
    document.body
  );
}
