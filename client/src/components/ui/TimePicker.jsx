import { Clock, X } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const HOURS_12 = ['12', '01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11'];
const MINUTES_STEP_5 = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'];

function parse24h(val) {
  if (!val || !/^\d{2}:\d{2}$/.test(val)) {
    return { hour12: '10', minute: '00', period: 'PM' };
  }
  const [hStr, mStr] = val.split(':');
  const h24 = Number(hStr);
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return {
    hour12: String(h12).padStart(2, '0'),
    minute: mStr,
    period,
  };
}

function to24h({ hour12, minute, period }) {
  let h = Number(hour12);
  if (period === 'AM') {
    if (h === 12) h = 0;
  } else if (h !== 12) {
    h += 12;
  }
  return `${String(h).padStart(2, '0')}:${minute}`;
}

function formatDisplay12h(val) {
  if (!val || !/^\d{2}:\d{2}$/.test(val)) return '';
  const { hour12, minute, period } = parse24h(val);
  return `${Number(hour12)}:${minute} ${period}`;
}

export function TimePicker({
  id,
  value = '',
  onChange,
  placeholder = 'Select time',
  ariaLabel = 'Select time',
  className = '',
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState(null);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  const currentParts = parse24h(value);

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const width = Math.min(Math.max(rect.width, 240), window.innerWidth - 24);
    const left = Math.max(12, Math.min(rect.left, window.innerWidth - width - 12));
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const openUpward = spaceBelow < 250 && spaceAbove > spaceBelow;

    setMenuStyle({
      position: 'fixed',
      left,
      width,
      ...(openUpward
        ? { bottom: window.innerHeight - rect.top + 6 }
        : { top: rect.bottom + 6 }),
      backgroundColor: 'var(--surface)',
      borderColor: 'var(--border)',
    });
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
      if (
        !containerRef.current?.contains(e.target) &&
        !menuRef.current?.contains(e.target)
      ) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    const handleScrollOrResize = (e) => {
      if (e?.type === 'scroll' && menuRef.current?.contains(e.target)) return;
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

  const displayText = formatDisplay12h(value);

  const selectPart = (partial) => {
    const next = to24h({ ...currentParts, ...partial });
    onChange?.(next);
  };

  const setNow = () => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    onChange?.(`${hh}:${mm}`);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className="sw-input flex w-full items-center justify-between gap-2 py-2 text-left text-sm"
      >
        <span className={`truncate tabular-nums ${displayText ? 'text-sw-text' : 'text-sw-muted'}`}>
          {displayText || placeholder}
        </span>
        <span className="flex shrink-0 items-center gap-1">
          {value && (
            <span
              role="button"
              tabIndex={0}
              aria-label="Clear time"
              onClick={(e) => {
                e.stopPropagation();
                onChange?.('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.stopPropagation();
                  onChange?.('');
                }
              }}
              className="rounded-full p-0.5 text-sw-muted hover:bg-sw-accentSubtle hover:text-sw-primary"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          )}
          <Clock
            className={`h-4 w-4 transition ${isOpen ? 'text-sw-primary' : 'text-sw-muted'}`}
          />
        </span>
      </button>

      {isOpen &&
        menuStyle &&
        createPortal(
          <div
            ref={menuRef}
            style={menuStyle}
            className="z-[9999] space-y-3 rounded-2xl border p-3 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-sw-text">Select Time</span>
              <div className="inline-flex rounded-xl border border-sw-border bg-sw-bg p-0.5">
                {['AM', 'PM'].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => selectPart({ period: p })}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                      currentParts.period === p && value
                        ? 'bg-sw-primary text-white'
                        : 'text-sw-muted hover:text-sw-text'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-sw-muted">
                  Hour
                </p>
                <div className="grid grid-cols-4 gap-1">
                  {HOURS_12.map((h) => {
                    const active = Boolean(value) && currentParts.hour12 === h;
                    return (
                      <button
                        key={h}
                        type="button"
                        onClick={() => selectPart({ hour12: h })}
                        className={`rounded-lg py-1 text-xs font-medium tabular-nums transition ${
                          active
                            ? 'bg-sw-primary text-white'
                            : 'bg-sw-bg/70 text-sw-text hover:bg-sw-accentSubtle'
                        }`}
                      >
                        {h}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-sw-muted">
                  Min
                </p>
                <div className="grid grid-cols-4 gap-1">
                  {MINUTES_STEP_5.map((m) => {
                    const active = Boolean(value) && currentParts.minute === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => selectPart({ minute: m })}
                        className={`rounded-lg py-1 text-xs font-medium tabular-nums transition ${
                          active
                            ? 'bg-sw-primary text-white'
                            : 'bg-sw-bg/70 text-sw-text hover:bg-sw-accentSubtle'
                        }`}
                      >
                        {m}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-sw-border/70 pt-2">
              <button
                type="button"
                onClick={setNow}
                className="text-xs font-semibold text-sw-primary hover:underline"
              >
                Use Current Time
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-xl bg-sw-accentSubtle px-3 py-1 text-xs font-semibold text-sw-primary"
              >
                Done
              </button>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
