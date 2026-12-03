import { X } from 'lucide-react';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';

export function Drawer({ isOpen, title, onClose, children, footer = null }) {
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
    <div className="fixed inset-0 z-50 !mt-0 flex justify-end bg-black/50 backdrop-blur-[2px]">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <aside
        className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-sw-border bg-sw-surface shadow-2xl"
        style={{ backgroundColor: 'var(--surface)', color: 'var(--text-primary)' }}
      >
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

        <div className="flex-1 overflow-y-auto p-5">{children}</div>

        {footer && <div className="border-t border-sw-border p-4">{footer}</div>}
      </aside>
    </div>,
    document.body
  );
}
