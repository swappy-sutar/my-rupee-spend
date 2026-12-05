import { Delete, Fingerprint, Lock, LogOut } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAppLockStore } from '../../store/useAppLockStore';
import { useAuthStore } from '../../store/useAuthStore';
import { BrandLogo } from '../ui/BrandLogo';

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

export function AppLockScreen() {
  const user = useAuthStore((s) => s.user);
  const logoutUser = useAuthStore((s) => s.logoutUser);
  const {
    biometricEnabled,
    unlockWithPin,
    unlockWithBiometric,
    disableAppLock,
  } = useAppLockStore();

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

  // Allow typing PIN directly on physical keyboards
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

  const handleForgotPinSignOut = async () => {
    disableAppLock(user?.id);
    await logoutUser();
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-y-auto bg-sw-bg/95 px-4 py-6 backdrop-blur-2xl"
      role="dialog"
      aria-modal="true"
      aria-label="App Locked"
    >
      {/* Ambient radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-1/2 top-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-25 blur-3xl"
        style={{
          background: 'radial-gradient(circle, #8B5CF6 0%, #EC4899 45%, transparent 72%)',
        }}
      />

      <div className="relative w-full max-w-[360px] space-y-6 rounded-3xl border border-sw-border/80 bg-sw-surface/95 p-6 text-center shadow-2xl">
        {/* Brand & User Header */}
        <div className="flex flex-col items-center gap-3">
          <BrandLogo size="lg" showSubtitle={false} />

          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/25 bg-purple-500/10 px-3 py-1 text-[11px] font-semibold text-sw-primary">
              <Lock className="h-3 w-3" />
              <span>Vault Locked</span>
            </div>
            {user?.name && (
              <p className="pt-1 text-sm font-medium text-sw-text">
                Welcome back, <span className="font-bold">{user.name}</span>
              </p>
            )}
            <p className="text-xs text-sw-muted">
              {biometricEnabled
                ? 'Enter your PIN or use fingerprint to unlock'
                : 'Enter your 4–6 digit PIN to continue'}
            </p>
          </div>
        </div>

        {/* PIN Dots */}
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
                      ? 'scale-110 border-purple-400 bg-gradient-to-br from-violet-400 to-fuchsia-500 shadow-[0_0_12px_rgba(168,85,247,0.65)]'
                      : 'border-sw-border bg-sw-bg/40'
                  }`}
                />
              );
            })}
          </div>

          {error && (
            <p className="rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-400">
              {error}
            </p>
          )}

          {/* Circular Banking-style Numeric Keypad */}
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
                    className="flex h-14 w-14 items-center justify-center rounded-full border border-purple-500/35 bg-purple-500/15 text-purple-300 shadow-sm transition hover:bg-purple-500/25 active:scale-90 disabled:opacity-50"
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
                    className="flex h-14 w-14 items-center justify-center rounded-full border border-sw-border/70 bg-sw-bg/50 text-sw-muted transition hover:bg-sw-accentSubtle hover:text-sw-text active:scale-90"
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
                  className="flex h-14 w-14 items-center justify-center rounded-full border border-sw-border/80 bg-sw-bg/60 text-lg font-semibold text-sw-text shadow-sm transition hover:border-purple-500/40 hover:bg-sw-accentSubtle active:scale-90"
                >
                  {key}
                </button>
              );
            })}
          </div>

          <button
            type="submit"
            disabled={isVerifying || pin.length < 4}
            className="w-full rounded-2xl bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 py-3 text-sm font-semibold text-white shadow-lg shadow-purple-600/25 transition hover:brightness-110 active:scale-[0.99] disabled:opacity-45 disabled:shadow-none"
          >
            {isVerifying ? 'Unlocking...' : 'Unlock App'}
          </button>
        </form>

        <div className="border-t border-sw-border/70 pt-3">
          <button
            type="button"
            onClick={handleForgotPinSignOut}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-sw-muted transition hover:text-rose-400"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Forgot PIN? Sign out to reset</span>
          </button>
        </div>
      </div>
    </div>
  );
}
