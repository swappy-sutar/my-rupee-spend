import { CheckCircle2, KeyRound, Users } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSharedTripStore } from '../../store/useSharedTripStore';
import { BottomSheet } from '../ui/BottomSheet';
import { Button } from '../ui/Button';

const MAX_DIGITS = 6;

export function JoinTripModal({ isOpen, onClose }) {
  const navigate = useNavigate();
  const joinByCode = useSharedTripStore((state) => state.joinByCode);

  const [digits, setDigits] = useState(Array(MAX_DIGITS).fill(''));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [joinedResult, setJoinedResult] = useState(null);
  const inputRefs = useRef([]);

  useEffect(() => {
    if (isOpen) {
      setDigits(Array(MAX_DIGITS).fill(''));
      setError('');
      setJoinedResult(null);
      setTimeout(() => {
        inputRefs.current[0]?.focus();
      }, 60);
    }
  }, [isOpen]);

  const codeValue = digits.join('');
  const isValidCodeLength = /^\d{4,6}$/.test(codeValue);

  const handleDigitChange = (index, rawVal) => {
    const cleaned = rawVal.replace(/\D/g, '');
    setError('');

    if (!cleaned) {
      setDigits((prev) => {
        const next = [...prev];
        next[index] = '';
        return next;
      });
      return;
    }

    if (cleaned.length > 1) {
      const pasted = cleaned.slice(0, MAX_DIGITS).split('');
      const next = Array(MAX_DIGITS).fill('');
      pasted.forEach((ch, idx) => {
        next[idx] = ch;
      });
      setDigits(next);
      const focusIdx = Math.min(pasted.length, MAX_DIGITS - 1);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    setDigits((prev) => {
      const next = [...prev];
      next[index] = cleaned;
      return next;
    });

    if (index < MAX_DIGITS - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (digits[index]) {
        setDigits((prev) => {
          const next = [...prev];
          next[index] = '';
          return next;
        });
      } else if (index > 0) {
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < MAX_DIGITS - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    const pastedText = e.clipboardData?.getData('text') || '';
    const onlyDigits = pastedText.replace(/\D/g, '').slice(0, MAX_DIGITS);
    if (!onlyDigits) return;
    e.preventDefault();
    setError('');
    const next = Array(MAX_DIGITS).fill('');
    onlyDigits.split('').forEach((ch, idx) => {
      next[idx] = ch;
    });
    setDigits(next);
    const focusIdx = Math.min(onlyDigits.length, MAX_DIGITS - 1);
    inputRefs.current[focusIdx]?.focus();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isValidCodeLength) {
      setError('Enter the 4–6 digit numeric invitation code.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const data = await joinByCode(codeValue);
      setJoinedResult(data);
    } catch (err) {
      setError(err?.message || 'Invalid, expired, or revoked invitation code.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenTrip = () => {
    const tripId = joinedResult?.trip?.id;
    onClose?.();
    if (tripId) {
      navigate(`/shared-trips/${tripId}`);
    }
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      title="Join Shared Trip"
      subtitle="Enter the invitation code shared by your partner."
      onClose={onClose}
      maxWidth="sm:max-w-md"
    >
      {joinedResult ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-600 dark:text-emerald-300">
              <CheckCircle2 className="h-5 w-5" />
              <span>Joined trip successfully!</span>
            </div>
            <p className="mt-2 text-base font-bold text-sw-text first-letter:uppercase">
              {joinedResult.trip?.title}
            </p>
            <p className="text-xs text-sw-muted">{joinedResult.trip?.destination}</p>

            {joinedResult.members?.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-emerald-500/20 pt-3">
                <Users className="h-3.5 w-3.5 text-sw-muted" />
                <span className="text-xs text-sw-muted">
                  Members: {joinedResult.members.map((m) => m.name).join(', ')}
                </span>
              </div>
            )}
          </div>

          <Button type="button" onClick={handleOpenTrip} className="w-full">
            Open Shared Trip Dashboard
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-500">
              {error}
            </div>
          )}

          <div className="flex items-center justify-center gap-2 py-2" onPaste={handlePaste}>
            {digits.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => {
                  inputRefs.current[idx] = el;
                }}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="one-time-code"
                maxLength={1}
                aria-label={`Digit ${idx + 1}`}
                value={digit}
                onChange={(e) => handleDigitChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                className="h-13 w-11 rounded-xl border border-sw-border bg-sw-surface text-center text-xl font-bold tabular-nums text-sw-text transition focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/25 sm:h-14 sm:w-12"
              />
            ))}
          </div>

          <p className="text-center text-[11px] text-sw-muted">
            Supports 4 to 6 digit codes • Paste full code directly
          </p>

          <Button
            type="submit"
            isLoading={loading}
            disabled={!isValidCodeLength}
            className="w-full"
          >
            {!loading && <KeyRound className="h-4 w-4" />}
            <span>Verify &amp; Join Trip</span>
          </Button>
        </form>
      )}
    </BottomSheet>
  );
}
