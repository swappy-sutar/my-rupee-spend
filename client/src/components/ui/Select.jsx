import { Check, ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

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
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  const selectedOption = options.find((opt) => String(opt.value) === String(value ?? ''));

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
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

      {isOpen && (
        <ul
          role="listbox"
          aria-label={ariaLabel || placeholder}
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
          className="absolute left-0 right-0 z-50 mt-1.5 max-h-60 min-w-[160px] overflow-y-auto rounded-2xl border p-1.5 shadow-2xl"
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
                      ? { backgroundColor: 'var(--accent-subtle)', color: 'var(--primary)' }
                      : undefined
                  }
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm transition ${
                    isSelected ? 'font-semibold' : 'text-sw-text hover:bg-sw-brandSoft'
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
                  {isSelected && <Check className="h-4 w-4 shrink-0 text-sw-primary" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
