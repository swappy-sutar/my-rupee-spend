import { Loader2, LogOut, UserCheck } from 'lucide-react';
import { useState } from 'react';
import { useAuthStore } from '../../store/useAuthStore';
import { showError, showSuccess } from '../../utils/toast';

export function GenderPromptModal() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const logoutUser = useAuthStore((s) => s.logoutUser);

  const [selected, setSelected] = useState('female');
  const [isSaving, setIsSaving] = useState(false);

  if (!isAuthenticated || !user || user.gender) {
    return null;
  }

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateProfile({ gender: selected });
      showSuccess('Profile updated!');
    } catch (err) {
      showError(err?.message || 'Unable to save selection');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gender-prompt-title"
    >
      <div className="sw-card w-full max-w-sm space-y-4 p-6 shadow-2xl">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sw-primary/15 text-sw-primary">
            <UserCheck className="h-5 w-5" />
          </span>
          <div>
            <h2 id="gender-prompt-title" className="text-base font-bold text-sw-text">
              Quick Profile Setup
            </h2>
            <p className="text-xs text-sw-muted">
              Select your gender to personalize cycle &amp; partner features
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {[
            { value: 'female', label: 'Female' },
            { value: 'male', label: 'Male' },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setSelected(opt.value)}
              className={`rounded-2xl border px-4 py-3 text-sm font-semibold transition ${
                selected === opt.value
                  ? 'border-sw-primary bg-sw-primary/15 text-sw-primary shadow-sm'
                  : 'border-sw-border bg-sw-bg text-sw-muted hover:text-sw-text'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          className="sw-btn-primary flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold disabled:opacity-60"
        >
          {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>{isSaving ? 'Saving...' : 'Continue'}</span>
        </button>

        <button
          type="button"
          onClick={logoutUser}
          className="flex w-full items-center justify-center gap-1.5 py-1 text-xs font-medium text-sw-muted transition hover:text-rose-400"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );
}
