import { CheckCircle2, Fingerprint, HeartHandshake, KeyRound, Lock, ShieldCheck, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuthStore } from '../../store/useAuthStore';
import { useIntimacyLockStore } from '../../store/useIntimacyLockStore';
import { useToastStore } from '../../store/useToastStore';
import { isBiometricSupported } from '../../utils/appLock';

export function IntimacyLockSettingsCard() {
  const user = useAuthStore((s) => s.user);
  const addToast = useToastStore((s) => s.addToast);
  const {
    enabled,
    biometricEnabled,
    enablePinLock,
    disableLock,
    enableBiometric,
    disableBiometric,
  } = useIntimacyLockStore();

  const [bioSupported, setBioSupported] = useState(false);
  const [showPinForm, setShowPinForm] = useState(false);
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [savingPin, setSavingPin] = useState(false);
  const [togglingBio, setTogglingBio] = useState(false);

  useEffect(() => {
    isBiometricSupported().then(setBioSupported);
  }, []);

  const handleSavePin = async (e) => {
    e.preventDefault();
    setPinError('');
    if (!/^\d{4,6}$/.test(pin)) {
      setPinError('Enter a 4 to 6 digit numeric PIN.');
      return;
    }
    if (pin !== confirmPin) {
      setPinError('PINs do not match.');
      return;
    }
    setSavingPin(true);
    try {
      await enablePinLock(user?.id, pin);
      setPin('');
      setConfirmPin('');
      setShowPinForm(false);
      addToast({
        type: 'success',
        message: enabled ? 'Intimacy Vault PIN updated.' : 'Intimacy Vault Lock enabled.',
      });
    } catch (err) {
      setPinError(err?.message || 'Could not save Intimacy Vault PIN.');
    } finally {
      setSavingPin(false);
    }
  };

  const handleToggleBiometric = async () => {
    if (biometricEnabled) {
      disableBiometric(user?.id);
      addToast({ type: 'success', message: 'Intimacy fingerprint unlock disabled.' });
      return;
    }
    setTogglingBio(true);
    try {
      await enableBiometric(user);
      addToast({ type: 'success', message: 'Intimacy fingerprint unlock enabled.' });
    } catch (err) {
      addToast({
        type: 'error',
        message:
          err?.name === 'NotAllowedError'
            ? 'Biometric prompt was cancelled.'
            : err?.message || 'Unable to enable fingerprint unlock on this device.',
      });
    } finally {
      setTogglingBio(false);
    }
  };

  const handleDisableLock = () => {
    disableLock(user?.id);
    setShowPinForm(false);
    setPin('');
    setConfirmPin('');
    addToast({ type: 'success', message: 'Intimacy Vault Lock turned off.' });
  };

  return (
    <section className="sw-card p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <HeartHandshake className="h-4 w-4 text-pink-400" />
          <h3 className="text-sm font-semibold text-sw-text">
            Our Little Secrets Lock (PIN &amp; Fingerprint)
          </h3>
        </div>
        {enabled && (
          <span className="inline-flex items-center gap-1 rounded-full bg-pink-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-pink-400">
            <ShieldCheck className="h-3 w-3" />
            <span>Locked</span>
          </span>
        )}
      </div>

      <p className="text-xs text-sw-muted">
        Require a separate 4–6 digit PIN or fingerprint every time you open{' '}
        <span className="font-semibold text-sw-text">Intimacy Tracker</span>.
      </p>

      {!enabled && !showPinForm && (
        <button
          type="button"
          onClick={() => setShowPinForm(true)}
          className="sw-btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold"
        >
          <Lock className="h-3.5 w-3.5" />
          <span>Enable Intimacy Vault Lock</span>
        </button>
      )}

      {showPinForm && (
        <form
          onSubmit={handleSavePin}
          className="space-y-3 rounded-2xl border border-sw-border bg-sw-bg/40 p-4"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="intimacy-lock-pin"
                className="mb-1 block text-xs font-medium text-sw-text"
              >
                {enabled ? 'New 4–6 Digit PIN' : 'Create 4–6 Digit PIN'}
              </label>
              <input
                id="intimacy-lock-pin"
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                value={pin}
                onChange={(e) => {
                  setPinError('');
                  setPin(e.target.value.replace(/\D/g, '').slice(0, 6));
                }}
                placeholder="e.g. 2580"
                className="sw-input text-sm tracking-widest"
              />
            </div>
            <div>
              <label
                htmlFor="intimacy-lock-pin-confirm"
                className="mb-1 block text-xs font-medium text-sw-text"
              >
                Confirm PIN
              </label>
              <input
                id="intimacy-lock-pin-confirm"
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                value={confirmPin}
                onChange={(e) => {
                  setPinError('');
                  setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 6));
                }}
                placeholder="Re-enter PIN"
                className="sw-input text-sm tracking-widest"
              />
            </div>
          </div>

          {pinError && <p className="text-xs font-medium text-rose-400">{pinError}</p>}

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setShowPinForm(false);
                setPin('');
                setConfirmPin('');
                setPinError('');
              }}
              className="sw-btn-secondary px-3.5 py-1.5 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingPin}
              className="sw-btn-primary inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold disabled:opacity-50"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{savingPin ? 'Saving...' : 'Save PIN'}</span>
            </button>
          </div>
        </form>
      )}

      {enabled && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sw-border px-3.5 py-3">
            <div className="flex items-start gap-2.5">
              <Fingerprint className="mt-0.5 h-4 w-4 shrink-0 text-pink-400" />
              <div>
                <p className="text-xs font-semibold text-sw-text">
                  Fingerprint / Biometric Unlock
                </p>
                <p className="text-[11px] text-sw-muted">
                  {bioSupported
                    ? 'Use your device fingerprint or Face ID to open Our Little Secrets.'
                    : 'Requires HTTPS (or localhost) with device biometrics enabled.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={!bioSupported || togglingBio}
              onClick={handleToggleBiometric}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition disabled:opacity-45 ${
                biometricEnabled
                  ? 'border border-emerald-500/35 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25'
                  : 'border border-sw-border bg-sw-bg/60 text-sw-text hover:bg-sw-accentSubtle'
              }`}
            >
              {togglingBio
                ? 'Verifying...'
                : biometricEnabled
                ? 'Enabled (Turn Off)'
                : 'Enable Fingerprint'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowPinForm((prev) => !prev)}
              className="sw-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>Change PIN</span>
            </button>
            <button
              type="button"
              onClick={handleDisableLock}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-400 transition hover:bg-rose-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Turn Off Lock</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
