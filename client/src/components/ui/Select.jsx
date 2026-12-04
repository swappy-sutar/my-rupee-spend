import { Check, ChevronDown } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/**
 * Custom purple-themed Select dropdown replacing native OS <select> popups.
 * Options can be [{ value, label, color? }].
 */
export function Select({
  id,
  value,
  onChange,
  options = [],
  placeholder = 'Select...',
  ariaLabel,
  disabled = false,
  className = '',
  buttonClassName = '',
  romance = false,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState(null);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  const selectedOption = options.find((opt) => String(opt.value) === String(value ?? ''));

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const minMenuWidth = Math.max(rect.width, 160);
    const maxAllowedWidth = Math.max(160, window.innerWidth - 24);
    const width = Math.min(minMenuWidth, maxAllowedWidth);
    const left = Math.max(12, Math.min(rect.left, window.innerWidth - width - 12));

    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const openUpward = spaceBelow < 180 && spaceAbove > spaceBelow;

    if (openUpward) {
      setMenuStyle({
        position: 'fixed',
        left,
        bottom: window.innerHeight - rect.top + 6,
        width,
        maxHeight: Math.max(120, Math.min(240, spaceAbove)),
        backgroundColor: 'var(--surface)',
        borderColor: 'var(--border)',
      });
    } else {
      setMenuStyle({
        position: 'fixed',
        left,
        top: rect.bottom + 6,
        width,
        maxHeight: Math.max(120, Math.min(240, spaceBelow)),
        backgroundColor: 'var(--surface)',
        borderColor: 'var(--border)',
      });
    }
  }, []);

  useLayoutEffect(() => {
    if (!isOpen) {
      setMenuStyle(null);
      return;
    }
    updatePosition();
  }, [isOpen, updatePosition]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleClickOutside = (e) => {
      const clickedInsideTrigger = containerRef.current?.contains(e.target);
      const clickedInsideMenu = menuRef.current?.contains(e.target);
      if (!clickedInsideTrigger && !clickedInsideMenu) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    const handleScrollOrResize = (e) => {
      if (e?.type === 'scroll' && menuRef.current?.contains(e.target)) {
        return;
      }
      updatePosition();
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
    };
  }, [isOpen, updatePosition]);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        className={`sw-input flex items-center justify-between gap-2 text-left disabled:cursor-not-allowed disabled:opacity-60 ${buttonClassName}`}
      >
        <span className="flex min-w-0 items-center gap-2">
          {selectedOption?.color && (
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: selectedOption.color }}
            />
          )}
          <span className={`truncate ${selectedOption ? 'text-sw-text' : 'text-sw-muted'}`}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-sw-muted transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-sw-primary' : ''
          }`}
        />
      </button>

      {isOpen &&
        menuStyle &&
        createPortal(
          <ul
            ref={menuRef}
            role="listbox"
            aria-label={ariaLabel || placeholder}
            style={
              romance
                ? {
                    ...menuStyle,
                    backgroundColor: 'var(--rm-plum)',
                    borderColor: 'var(--rm-border)',
                    color: 'var(--rm-text)',
                  }
                : menuStyle
            }
            className={`${
              romance ? 'intimacy-romance-theme backdrop-blur-md ' : ''
            }z-[9999] overflow-y-auto rounded-2xl border p-1.5 shadow-2xl`}
          >
            {options.map((opt) => {
              const isSelected = String(opt.value) === String(value ?? '');
              return (
                <li key={String(opt.value)}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange?.(opt.value);
                      setIsOpen(false);
                    }}
                    style={
                      isSelected
                        ? romance
                          ? { backgroundColor: 'rgba(244, 114, 182, 0.18)', color: 'var(--rm-pink)' }
                          : { backgroundColor: 'var(--accent-subtle)', color: 'var(--primary)' }
                        : undefined
                    }
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm transition ${
                      isSelected
                        ? 'font-semibold'
                        : romance
                        ? 'hover:bg-pink-500/10'
                        : 'text-sw-text hover:bg-sw-brandSoft'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      {opt.color && (
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: opt.color }}
                        />
                      )}
                      <span className="truncate">{opt.label}</span>
                    </span>
                    {isSelected && (
                      <Check
                        className={`h-4 w-4 shrink-0 ${
                          romance ? 'text-pink-400' : 'text-sw-primary'
                        }`}
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>,
          document.body,
        )}
    </div>
  );
}
