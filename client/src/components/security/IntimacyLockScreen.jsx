import { ArrowLeft, Delete, Fingerprint, Heart, Lock } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useIntimacyLockStore } from '../../store/useIntimacyLockStore';

const KEYPAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'bio', '0', 'del'];

function triggerHaptic(pattern = 12) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore on browsers that block vibration
  }
}

export function IntimacyLockScreen() {
  const navigate = useNavigate();
  const { biometricEnabled, unlockWithPin, unlockWithBiometric } = useIntimacyLockStore();

  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const attemptedAutoBioRef = useRef(false);

  const handleBiometricUnlock = useCallback(async () => {
    setError('');
    setIsVerifying(true);
    try {
      const ok = await unlockWithBiometric();
      if (!ok) {
        setError('Fingerprint verification did not complete. Enter your PIN.');
      }
    } catch (err) {
      if (err?.name !== 'NotAllowedError') {
        setError(err?.message || 'Biometric unlock failed. Enter your PIN.');
      }
    } finally {
      setIsVerifying(false);
    }
  }, [unlockWithBiometric]);

  const handlePinSubmit = useCallback(
    async (candidatePin = pin) => {
      if (candidatePin.length < 4) {
        setError('Enter your 4 to 6 digit PIN.');
        return;
      }
      setError('');
      setIsVerifying(true);
      try {
        const valid = await unlockWithPin(candidatePin);
        if (!valid) {
          triggerHaptic([35, 45, 35]);
          setError('Incorrect PIN. Please try again.');
          setPin('');
        }
      } catch (err) {
        triggerHaptic([35, 45, 35]);
        setError(err?.message || 'Incorrect PIN. Please try again.');
        setPin('');
      } finally {
        setIsVerifying(false);
      }
    },
    [pin, unlockWithPin]
  );

  useEffect(() => {
    if (biometricEnabled && !attemptedAutoBioRef.current) {
      attemptedAutoBioRef.current = true;
      handleBiometricUnlock();
    }
  }, [biometricEnabled, handleBiometricUnlock]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (isVerifying) return;
      if (/^[0-9]$/.test(e.key)) {
        setError('');
        setPin((prev) => (prev.length < 6 ? `${prev}${e.key}` : prev));
      } else if (e.key === 'Backspace') {
        setError('');
        setPin((prev) => prev.slice(0, -1));
      } else if (e.key === 'Enter' && pin.length >= 4) {
        handlePinSubmit(pin);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isVerifying, pin, handlePinSubmit]);

  const handleKeyPress = (key) => {
    if (isVerifying) return;
    triggerHaptic(12);
    setError('');
    if (key === 'del') {
      setPin((prev) => prev.slice(0, -1));
      return;
    }
    if (key === 'bio') {
      if (biometricEnabled) handleBiometricUnlock();
      return;
    }
    if (pin.length >= 6) return;
    setPin((prev) => `${prev}${key}`);
  };

  const handleGoBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  return (
    <div
      className="intimacy-romance-theme fixed inset-0 z-[90] flex flex-col items-center justify-center overflow-y-auto bg-sw-bg/95 px-4 py-6 backdrop-blur-2xl"
      role="dialog"
      aria-modal="true"
      aria-label="Our Little Secrets Locked"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-1/2 top-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-30 blur-3xl"
        style={{
          background: 'radial-gradient(circle, #EC4899 0%, #701D43 45%, transparent 72%)',
        }}
      />

      <div
        className="relative w-full max-w-[360px] space-y-6 rounded-3xl border p-6 text-center shadow-2xl"
        style={{
          backgroundColor: 'var(--rm-card, #1d1122)',
          borderColor: 'var(--rm-border, rgba(244, 114, 182, 0.22))',
        }}
      >
        <div className="flex flex-col items-center gap-2.5">
          <span
            className="flex h-12 w-12 items-center justify-center rounded-2xl shadow-lg"
            style={{
              background: 'linear-gradient(135deg, rgba(236, 72, 153, 0.22), rgba(112, 29, 67, 0.35))',
              color: '#F472B6',
              border: '1px solid rgba(244, 114, 182, 0.35)',
            }}
          >
            <Heart className="h-6 w-6 fill-current" />
          </span>

          <h2 className="text-lg font-bold tracking-tight" style={{ color: 'var(--rm-text, #fdf2f8)' }}>
            Our Little Secrets
          </h2>

          <div
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold"
            style={{
              backgroundColor: 'rgba(244, 114, 182, 0.14)',
              color: 'var(--rm-pink, #f472b6)',
              border: '1px solid rgba(244, 114, 182, 0.25)',
            }}
          >
            <Lock className="h-3 w-3" />
            <span>Private Vault Locked</span>
          </div>

          <p className="text-xs" style={{ color: 'var(--rm-muted, #c4b5fd)' }}>
            {biometricEnabled
              ? 'Enter your PIN or use fingerprint to open'
              : 'Enter your 4–6 digit PIN to open'}
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handlePinSubmit();
          }}
          className="space-y-5"
        >
          <div className="flex items-center justify-center gap-3.5 py-1" aria-label="PIN progress">
            {[0, 1, 2, 3, 4, 5].map((idx) => {
              const filled = idx < pin.length;
              const visibleSlot = idx < 4 || idx < pin.length;
              if (!visibleSlot) return null;
              return (
                <span
                  key={idx}
                  className={`h-3.5 w-3.5 rounded-full border-2 transition-all duration-150 ${
                    filled
                      ? 'scale-110 border-pink-400 bg-gradient-to-br from-pink-400 to-rose-600 shadow-[0_0_12px_rgba(244,114,182,0.65)]'
                      : 'border-pink-300 bg-pink-100/60 dark:border-pink-500/30 dark:bg-white/5'
                  }`}
                />
              );
            })}
          </div>

          {error && (
            <p className="rounded-xl border border-rose-500/30 bg-rose-500/15 px-3 py-1.5 text-xs font-medium text-rose-600 dark:text-rose-300">
              {error}
            </p>
          )}

          <div className="mx-auto grid max-w-[236px] grid-cols-3 place-items-center gap-3">
            {KEYPAD.map((key) => {
              if (key === 'bio') {
                if (!biometricEnabled) return <div key="bio-empty" className="h-14 w-14" />;
                return (
                  <button
                    key="bio"
                    type="button"
                    disabled={isVerifying}
                    onClick={() => handleKeyPress('bio')}
                    aria-label="Unlock with Fingerprint"
                    title="Unlock with Fingerprint"
                    className="flex h-14 w-14 items-center justify-center rounded-full border border-pink-400/50 bg-pink-100/80 text-pink-600 shadow-sm transition hover:bg-pink-200/80 active:scale-90 disabled:opacity-50 dark:border-pink-500/40 dark:bg-pink-500/15 dark:text-pink-300 dark:hover:bg-pink-500/25"
                  >
                    <Fingerprint className="h-6 w-6" />
                  </button>
                );
              }
              if (key === 'del') {
                return (
                  <button
                    key="del"
                    type="button"
                    onClick={() => handleKeyPress('del')}
                    aria-label="Delete digit"
                    className="flex h-14 w-14 items-center justify-center rounded-full border border-pink-300/50 bg-pink-50/70 text-pink-700 transition hover:bg-pink-100 hover:text-pink-950 active:scale-90 dark:border-pink-500/20 dark:bg-white/5 dark:text-pink-200/80 dark:hover:bg-pink-500/15 dark:hover:text-white"
                  >
                    <Delete className="h-5 w-5" />
                  </button>
                );
              }
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleKeyPress(key)}
                  className="flex h-14 w-14 items-center justify-center rounded-full border border-pink-300/60 bg-pink-50/90 text-lg font-semibold text-pink-950 shadow-sm transition hover:border-pink-400 hover:bg-pink-100 active:scale-90 dark:border-pink-500/25 dark:bg-white/5 dark:text-white dark:hover:border-pink-400/50 dark:hover:bg-pink-500/20"
                >
                  {key}
                </button>
              );
            })}
          </div>

          <button
            type="submit"
            disabled={isVerifying || pin.length < 4}
            className="rm-cta w-full py-3 text-sm font-semibold disabled:opacity-45"
          >
            {isVerifying ? 'Unlocking...' : 'Unlock Our Little Secrets'}
          </button>
        </form>

        <div className="border-t pt-3" style={{ borderColor: 'var(--rm-border, rgba(244,114,182,0.2))' }}>
          <button
            type="button"
            onClick={handleGoBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium transition hover:opacity-85"
            style={{ color: 'var(--rm-muted, #c4b5fd)' }}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Go Back</span>
          </button>
        </div>
      </div>
    </div>
  );
}
