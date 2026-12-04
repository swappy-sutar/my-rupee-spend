import { Globe, Laptop, Lock, LogOut, Moon, Palette, ShieldCheck, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ConfirmationModal } from '../components/intimacy/ConfirmationModal';
import { PrivacySettingsPanel } from '../components/intimacy/PrivacySettingsPanel';
import { AppLockSettingsCard } from '../components/security/AppLockSettingsCard';
import { IntimacyLockSettingsCard } from '../components/security/IntimacyLockSettingsCard';
import { BrandLogo } from '../components/ui/BrandLogo';
import { LoadingSkeleton } from '../components/ui/LoadingSkeleton';
import { listIntimacyRecords } from '../services/intimacyService';
import { useAuthStore } from '../store/useAuthStore';
import { useIntimacyStore } from '../store/useIntimacyStore';
import { useThemeStore } from '../store/useThemeStore';
import { useToastStore } from '../store/useToastStore';
import { formatUtcToTimezone } from '../utils/dateUtils';

const THEME_MODES = [
  { value: 'system', label: 'System', Icon: Laptop },
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
];

export function SettingsPage() {
  const { user, logoutUser, logoutAllUsers } = useAuthStore();
  const { mode, setThemeMode } = useThemeStore();
  const userTimezone = user?.timezone || 'Asia/Kolkata';
  const addToast = useToastStore((s) => s.addToast);

  const {
    privacySettings,
    privacyPrefs,
    isLoadingPrivacy,
    fetchPrivacySettings,
    updatePrivacyPrefs,
    updateConsent,
    deleteAllPersonalRecords,
    subscribeRealtime,
  } = useIntimacyStore();

  const [updatingConsent, setUpdatingConsent] = useState(false);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [deletingAll, setDeletingAll] = useState(false);

  useEffect(() => {
    fetchPrivacySettings();
    const unsub = subscribeRealtime(fetchPrivacySettings);
    return () => unsub();
  }, [fetchPrivacySettings, subscribeRealtime]);

  const handleToggleConsent = async (partnerId, enabled) => {
    setUpdatingConsent(true);
    try {
      await updateConsent({ partnerId, enabled });
      addToast({
        type: 'success',
        message: enabled ? 'Partner sharing consent enabled' : 'Partner sharing consent revoked',
      });
    } catch (err) {
      addToast({ type: 'error', message: err?.message || 'Unable to update consent' });
    } finally {
      setUpdatingConsent(false);
    }
  };

  const handleExportRecords = async () => {
    try {
      const allPersonal = [];
      let page = 1;
      let hasNext = true;
      while (hasNext) {
        const res = await listIntimacyRecords({ page, limit: 100 });
        const batch = (res.data || []).filter((r) => r.isOwner !== false);
        allPersonal.push(...batch);
        hasNext = Boolean(res.meta?.hasNextPage);
        page += 1;
      }
      const blob = new Blob([JSON.stringify(allPersonal, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `intimacy-journal-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      addToast({
        type: 'success',
        message: `Exported ${allPersonal.length} personal record(s)`,
      });
    } catch (err) {
      addToast({ type: 'error', message: err?.message || 'Unable to export records' });
    }
  };

  const handleDeleteAll = async () => {
    setDeletingAll(true);
    try {
      const res = await deleteAllPersonalRecords();
      addToast({
        type: 'success',
        message: `Deleted ${res?.deletedCount || 0} personal record(s)`,
      });
      fetchPrivacySettings();
    } catch (err) {
      addToast({ type: 'error', message: err?.message || 'Unable to delete records' });
    } finally {
      setDeletingAll(false);
      setConfirmDeleteAll(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5 pb-20 sm:pb-8">
      <div>
        <h2 className="text-xl font-bold text-sw-text">Settings</h2>
        <p className="text-xs text-sw-muted">
          Appearance, localization, intimacy privacy, and session security
        </p>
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
          Reporting Timezone: <strong className="text-sw-text">{userTimezone}</strong>
        </p>
      </section>

      <section
        id="intimacy-privacy"
        className="sw-card space-y-4 p-5"
        style={{
          '--rm-bg': 'var(--background)',
          '--rm-plum': 'var(--surface-secondary)',
          '--rm-card': 'var(--surface-secondary)',
          '--rm-text': 'var(--text-primary)',
          '--rm-muted': 'var(--text-secondary)',
          '--rm-border': 'var(--border)',
          '--rm-pink': 'var(--primary)',
          '--rm-rose': '#fb7185',
          '--rm-lavender': 'var(--primary)',
          '--rm-glow': 'transparent',
        }}
      >
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-sw-primary" />
          <div>
            <h3 className="text-sm font-semibold text-sw-text">
              Intimacy Tracker Privacy Settings
            </h3>
            <p className="text-[11px] text-sw-muted">
              Manage partner consent, preview sealing, and personal journal ownership
            </p>
          </div>
        </div>

        {isLoadingPrivacy ? (
          <LoadingSkeleton count={3} />
        ) : (
          <>
            <PrivacySettingsPanel
              partners={privacySettings?.partners || []}
              privacyPrefs={privacyPrefs}
              onUpdatePrefs={updatePrivacyPrefs}
              onToggleConsent={handleToggleConsent}
              onExportRecords={handleExportRecords}
              onRequestDeleteAll={() => setConfirmDeleteAll(true)}
              isUpdatingConsent={updatingConsent}
            />

            <div className="space-y-3 rounded-2xl border border-sw-border bg-sw-brandSoft p-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-sw-primary" />
                <h4 className="text-sm font-semibold text-sw-text">
                  Privacy &amp; Access Log
                </h4>
              </div>
              <p className="text-[11px] text-sw-muted">
                Only action types and timestamps are logged. Notes and locations are never stored in logs.
              </p>

              {(privacySettings?.auditLogs || []).length === 0 ? (
                <p className="text-xs text-sw-muted">
                  No privacy activity recorded yet.
                </p>
              ) : (
                <div className="divide-y divide-sw-border rounded-xl border border-sw-border bg-sw-surface">
                  {privacySettings.auditLogs.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                    >
                      <span className="font-medium text-sw-text">
                        {log.action.replace(/_/g, ' ')}
                      </span>
                      <span className="text-[11px] text-sw-muted">
                        {formatUtcToTimezone(log.createdAt, userTimezone)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </section>

      <AppLockSettingsCard />

      <IntimacyLockSettingsCard />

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

      <ConfirmationModal
        isOpen={confirmDeleteAll}
        title="Delete All Personal Records?"
        message="This permanently removes all Intimacy Tracker entries you own. This action cannot be undone."
        confirmLabel="Delete All Records"
        isLoading={deletingAll}
        onConfirm={handleDeleteAll}
        onCancel={() => setConfirmDeleteAll(false)}
      />
    </div>
  );
}
