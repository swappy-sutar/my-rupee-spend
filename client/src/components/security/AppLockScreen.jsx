import { Delete, Fingerprint, Lock, LogOut } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAppLockStore } from '../../store/useAppLockStore';
import { useAuthStore } from '../../store/useAuthStore';
import { BrandLogo } from '../ui/BrandLogo';

const KEYPAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];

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

  useEffect(() => {
    if (biometricEnabled && !attemptedAutoBioRef.current) {
      attemptedAutoBioRef.current = true;
      handleBiometricUnlock();
    }
  }, [biometricEnabled, handleBiometricUnlock]);

  const handlePinSubmit = async (candidatePin = pin) => {
    if (candidatePin.length < 4) {
      setError('Enter your 4 to 6 digit PIN.');
      return;
    }
    setError('');
    setIsVerifying(true);
    try {
      const valid = await unlockWithPin(candidatePin);
      if (!valid) {
        setError('Incorrect PIN. Please try again.');
        setPin('');
      }
    } finally {
      setIsVerifying(false);
    }
  };

  const handleKeyPress = (key) => {
    if (isVerifying) return;
    setError('');
    if (key === 'del') {
      setPin((prev) => prev.slice(0, -1));
      return;
    }
    if (!key) return;
    if (pin.length >= 6) return;
    const next = `${pin}${key}`;
    setPin(next);
  };

  const handleForgotPinSignOut = async () => {
    disableAppLock(user?.id);
    await logoutUser();
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-sw-bg/95 px-4 py-6 backdrop-blur-xl"
      role="dialog"
      aria-modal="true"
      aria-label="App Locked"
    >
      <div className="w-full max-w-sm space-y-6 rounded-3xl border border-sw-border bg-sw-surface p-6 text-center shadow-2xl">
        <div className="flex flex-col items-center gap-2">
          <div className="flex items-center gap-2.5">
            <BrandLogo size="sm" />
            <span className="text-lg font-bold tracking-tight text-sw-text">
              my<span className="text-sw-primary">₹</span>spend
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sw-primary/15 px-3 py-1 text-xs font-semibold text-sw-primary">
            <Lock className="h-3.5 w-3.5" />
            <span>App Locked</span>
          </span>
          {user?.name && (
            <p className="text-xs text-sw-muted">
              Welcome back, <span className="font-semibold text-sw-text">{user.name}</span>
            </p>
          )}
        </div>

        {/* PIN Dots / Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handlePinSubmit();
          }}
          className="space-y-4"
        >
          <div className="flex items-center justify-center gap-3 py-1" aria-label="PIN progress">
            {[0, 1, 2, 3, 4, 5].map((idx) => {
              const filled = idx < pin.length;
              const visibleSlot = idx < 4 || idx < pin.length;
              if (!visibleSlot) return null;
              return (
                <span
                  key={idx}
                  className={`h-3.5 w-3.5 rounded-full border transition-all ${
                    filled
                      ? 'scale-110 border-sw-primary bg-sw-primary shadow-sm'
                      : 'border-sw-border bg-transparent'
                  }`}
                />
              );
            })}
          </div>

          {/* Keyboard input fallback for desktop */}
          <input
            type="password"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={6}
            value={pin}
            onChange={(e) => {
              setError('');
              setPin(e.target.value.replace(/\D/g, '').slice(0, 6));
            }}
            placeholder="Enter 4–6 digit PIN"
            aria-label="Enter App Lock PIN"
            className="sw-input text-center text-sm tracking-[0.35em]"
          />

          {error && <p className="text-xs font-medium text-rose-400">{error}</p>}

          {/* Numeric Keypad */}
          <div className="mx-auto grid max-w-[240px] grid-cols-3 gap-2.5">
            {KEYPAD.map((key, idx) => {
              if (!key) return <div key={`empty-${idx}`} />;
              if (key === 'del') {
                return (
                  <button
                    key="del"
                    type="button"
                    onClick={() => handleKeyPress('del')}
                    aria-label="Delete digit"
                    className="flex h-12 items-center justify-center rounded-2xl border border-sw-border bg-sw-bg/60 text-sw-muted transition hover:bg-sw-accentSubtle hover:text-sw-text"
                  >
                    <Delete className="h-4.5 w-4.5" />
                  </button>
                );
              }
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleKeyPress(key)}
                  className="flex h-12 items-center justify-center rounded-2xl border border-sw-border bg-sw-bg/60 text-base font-semibold text-sw-text transition hover:bg-sw-accentSubtle active:scale-95"
                >
                  {key}
                </button>
              );
            })}
          </div>

          <button
            type="submit"
            disabled={isVerifying || pin.length < 4}
            className="sw-btn-primary w-full py-2.5 text-sm font-semibold disabled:opacity-50"
          >
            {isVerifying ? 'Unlocking...' : 'Unlock App'}
          </button>
        </form>

        {biometricEnabled && (
          <button
            type="button"
            disabled={isVerifying}
            onClick={handleBiometricUnlock}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-sw-primary/35 bg-sw-primary/10 px-4 py-2.5 text-xs font-semibold text-sw-primary transition hover:bg-sw-primary/20 disabled:opacity-50"
          >
            <Fingerprint className="h-4.5 w-4.5" />
            <span>Unlock with Fingerprint / Biometrics</span>
          </button>
        )}

        <div className="border-t border-sw-border pt-3">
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
