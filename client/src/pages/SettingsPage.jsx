import { Globe, Laptop, LogOut, Moon, Palette, Sun } from 'lucide-react';
import { BrandLogo } from '../components/ui/BrandLogo';
import { useAuthStore } from '../store/useAuthStore';
import { useThemeStore } from '../store/useThemeStore';

const THEME_MODES = [
  { value: 'system', label: 'System', Icon: Laptop },
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
];

export function SettingsPage() {
  const { user, logoutUser, logoutAllUsers } = useAuthStore();
  const { mode, setThemeMode } = useThemeStore();

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h2 className="text-xl font-bold text-sw-text">Settings</h2>
        <p className="text-xs text-sw-muted">Appearance, localization, and session security</p>
      </div>

      <section className="sw-card p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Palette className="h-4 w-4 text-sw-primary" />
          <h3 className="text-sm font-semibold text-sw-text">Theme Preference</h3>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {THEME_MODES.map(({ value, label, Icon }) => {
            const active = mode === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => setThemeMode(value)}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition ${
                  active
                    ? 'border-sw-primary bg-sw-accentSubtle text-sw-primary'
                    : 'border-sw-border bg-sw-surface text-sw-muted hover:text-sw-text'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="sw-card p-5 space-y-2">
        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-sw-primary" />
          <h3 className="text-sm font-semibold text-sw-text">Currency &amp; Timezone</h3>
        </div>
        <p className="text-xs text-sw-muted">
          Default Currency: <strong className="text-sw-text">{user?.defaultCurrency || 'INR'}</strong>
        </p>
        <p className="text-xs text-sw-muted">
          Reporting Timezone: <strong className="text-sw-text">{user?.timezone || 'Asia/Kolkata'}</strong>
        </p>
      </section>

      <section className="sw-card p-5 space-y-3">
        <h3 className="text-sm font-semibold text-sw-text">Sessions</h3>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={logoutUser}
            className="sw-btn-secondary inline-flex items-center gap-2 px-4 py-2 text-xs"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign out</span>
          </button>
          <button
            type="button"
            onClick={logoutAllUsers}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-medium text-rose-500 hover:bg-rose-500/20"
          >
            <span>Sign out all devices</span>
          </button>
        </div>
      </section>

      <section className="sw-card flex items-center justify-between gap-3 p-5">
        <BrandLogo size="sm" />
        <span className="text-[11px] font-medium text-sw-muted">INR • Asia/Kolkata</span>
      </section>
    </div>
  );
}
