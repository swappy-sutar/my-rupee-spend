import { Clock, X } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const HOURS_CLOCK = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const MINUTES_CLOCK = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'];

function parse24h(val) {
  if (!val || !/^\d{2}:\d{2}$/.test(val)) {
    return { hour12: 10, minute: '00', period: 'PM' };
  }
  const [hStr, mStr] = val.split(':');
  const h24 = Number(hStr);
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return {
    hour12: h12,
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
  return `${hour12}:${minute} ${period}`;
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
  const [mode, setMode] = useState('hour'); // 'hour' | 'minute'
  const [menuStyle, setMenuStyle] = useState(null);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  const currentParts = parse24h(value);

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const width = Math.min(288, window.innerWidth - 24);
    const left = Math.max(12, Math.min(rect.left, window.innerWidth - width - 12));
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const openUpward = spaceBelow < 360 && spaceAbove > spaceBelow;

    setMenuStyle({
      position: 'fixed',
      left,
      width,
      ...(openUpward
        ? { bottom: window.innerHeight - rect.top + 6 }
        : { top: rect.bottom + 6 }),
      backgroundColor: 'var(--rm-plum)',
      borderColor: 'var(--rm-border)',
      color: 'var(--rm-text)',
    });
  }, []);

  useLayoutEffect(() => {
    if (!isOpen) {
      setMenuStyle(null);
      return;
    }
    setMode('hour');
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

  // Clock hand angle (0deg = 12 o'clock)
  const handAngle =
    mode === 'hour'
      ? (currentParts.hour12 % 12) * 30
      : (Number(currentParts.minute) / 60) * 360;

  const dialItems = mode === 'hour' ? HOURS_CLOCK : MINUTES_CLOCK;
  const dialRadius = 82;
  const dialCenter = 108;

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
              className="rounded-full p-0.5 text-sw-muted hover:bg-pink-500/15 hover:text-pink-400"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          )}
          <Clock
            className={`h-4 w-4 transition ${isOpen ? 'text-pink-400' : 'text-sw-muted'}`}
          />
        </span>
      </button>

      {isOpen &&
        menuStyle &&
        createPortal(
          <div
            ref={menuRef}
            style={menuStyle}
            className="intimacy-romance-theme z-[9999] space-y-3.5 rounded-3xl border p-4 shadow-2xl backdrop-blur-md"
          >
            {/* Digital Readout + AM/PM */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 text-2xl font-bold tabular-nums">
                <button
                  type="button"
                  onClick={() => setMode('hour')}
                  className={`rounded-xl px-2.5 py-1 transition ${
                    mode === 'hour'
                      ? 'bg-pink-500/20 text-pink-400'
                      : 'text-sw-text hover:bg-sw-bg'
                  }`}
                >
                  {String(currentParts.hour12).padStart(2, '0')}
                </button>
                <span className="text-sw-muted">:</span>
                <button
                  type="button"
                  onClick={() => setMode('minute')}
                  className={`rounded-xl px-2.5 py-1 transition ${
                    mode === 'minute'
                      ? 'bg-pink-500/20 text-pink-400'
                      : 'text-sw-text hover:bg-sw-bg'
                  }`}
                >
                  {currentParts.minute}
                </button>
              </div>

              <div className="inline-flex rounded-xl border border-sw-border bg-sw-bg p-0.5">
                {['AM', 'PM'].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => selectPart({ period: p })}
                    style={
                      currentParts.period === p
                        ? {
                            background: 'linear-gradient(135deg, #701D43 0%, #DB2777 100%)',
                            color: '#ffffff',
                          }
                        : undefined
                    }
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      currentParts.period === p ? '' : 'text-sw-muted hover:text-sw-text'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {/* Analog Clock Face */}
            <div className="flex justify-center">
              <div
                className="relative h-[216px] w-[216px] rounded-full border border-pink-500/20 bg-sw-bg/80 shadow-inner"
                aria-label={mode === 'hour' ? 'Select hour' : 'Select minute'}
              >
                {/* Rotating Clock Hand */}
                <div
                  className="pointer-events-none absolute left-1/2 top-1/2 origin-bottom transition-transform duration-200"
                  style={{
                    width: '2px',
                    height: `${dialRadius - 14}px`,
                    marginLeft: '-1px',
                    marginTop: `-${dialRadius - 14}px`,
                    background: 'linear-gradient(to top, #DB2777, #F472B6)',
                    transform: `rotate(${handAngle}deg)`,
                  }}
                />
                {/* Center Pivot */}
                <span className="pointer-events-none absolute left-1/2 top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-pink-500 shadow" />

                {dialItems.map((item, idx) => {
                  const angleRad = ((idx * 30 - 90) * Math.PI) / 180;
                  const x = dialCenter + dialRadius * Math.cos(angleRad);
                  const y = dialCenter + dialRadius * Math.sin(angleRad);
                  const isSelected =
                    mode === 'hour'
                      ? currentParts.hour12 === item
                      : currentParts.minute === item;

                  return (
                    <button
                      key={String(item)}
                      type="button"
                      onClick={() => {
                        if (mode === 'hour') {
                          selectPart({ hour12: item });
                          setMode('minute');
                        } else {
                          selectPart({ minute: item });
                        }
                      }}
                      style={{
                        left: `${x}px`,
                        top: `${y}px`,
                        ...(isSelected
                          ? {
                              background: 'linear-gradient(135deg, #701D43 0%, #DB2777 100%)',
                              color: '#ffffff',
                            }
                          : undefined),
                      }}
                      className={`absolute flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-xs font-semibold tabular-nums transition ${
                        isSelected
                          ? 'shadow-md shadow-pink-500/40'
                          : 'text-sw-text hover:bg-pink-500/15'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-sw-border/70 pt-2.5">
              <button
                type="button"
                onClick={setNow}
                className="text-xs font-semibold text-pink-400 hover:underline"
              >
                Use Current Time
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                style={{
                  background: 'linear-gradient(135deg, #701D43 0%, #DB2777 100%)',
                  color: '#ffffff',
                }}
                className="rounded-xl px-4 py-1.5 text-xs font-semibold shadow-sm transition hover:opacity-90"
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
