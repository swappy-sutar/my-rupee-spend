import { ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ConfirmationModal } from '../../components/intimacy/ConfirmationModal';
import { IntimacyDashboardHeader } from '../../components/intimacy/IntimacyDashboardHeader';
import { PrivacySettingsCard } from '../../components/intimacy/PrivacySettingsCard';
import { LoadingSkeleton } from '../../components/ui/LoadingSkeleton';
import { listIntimacyRecords } from '../../services/intimacyService';
import { useAuthStore } from '../../store/useAuthStore';
import { useIntimacyStore } from '../../store/useIntimacyStore';
import { useToastStore } from '../../store/useToastStore';
import { formatUtcToTimezone } from '../../utils/dateUtils';

export function IntimacyPrivacyPage() {
  const userTimezone = useAuthStore((s) => s.user?.timezone || 'Asia/Kolkata');
  const addToast = useToastStore((s) => s.addToast);

  const {
    privacySettings,
    privacyPrefs,
    isLoadingPrivacy,
    fetchPrivacySettings,
    updatePrivacyPrefs,
    updateConsent,
    deleteAllPersonalRecords,
  } = useIntimacyStore();

  const [updatingConsent, setUpdatingConsent] = useState(false);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [deletingAll, setDeletingAll] = useState(false);

  useEffect(() => {
    fetchPrivacySettings();
  }, [fetchPrivacySettings]);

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
      const res = await listIntimacyRecords({ limit: 100 });
      const blob = new Blob([JSON.stringify(res.data || [], null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `intimacy-journal-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      addToast({ type: 'success', message: 'Personal records exported' });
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
    <div className="space-y-5 pb-16">
      <IntimacyDashboardHeader
        title="Privacy Settings"
        subtitle="Manage consent, preview masking, and data ownership"
        showAddButton={false}
      />

      {isLoadingPrivacy ? (
        <LoadingSkeleton count={4} />
      ) : (
        <>
          <PrivacySettingsCard
            partners={privacySettings?.partners || []}
            privacyPrefs={privacyPrefs}
            onUpdatePrefs={updatePrivacyPrefs}
            onToggleConsent={handleToggleConsent}
            onExportRecords={handleExportRecords}
            onRequestDeleteAll={() => setConfirmDeleteAll(true)}
            isUpdatingConsent={updatingConsent}
          />

          {/* Privacy-Safe Audit Log */}
          <section className="sw-card space-y-3 p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-sw-primary" />
              <h2 className="text-sm font-semibold text-sw-text">Privacy &amp; Access Log</h2>
            </div>
            <p className="text-[11px] text-sw-muted">
              Only action types and timestamps are logged. Sensitive notes and locations are never stored in logs.
            </p>

            {(privacySettings?.auditLogs || []).length === 0 ? (
              <p className="text-xs text-sw-muted">No privacy activity recorded yet.</p>
            ) : (
              <div className="divide-y divide-sw-border rounded-2xl border border-sw-border bg-sw-bg/40">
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
          </section>
        </>
      )}

      <ConfirmationModal
        isOpen={confirmDeleteAll}
        title="Delete All Personal Records?"
        message="This will permanently erase every Intimacy Tracker record you created, including any shared entries. This cannot be undone."
        confirmLabel="Delete Everything"
        isLoading={deletingAll}
        onConfirm={handleDeleteAll}
        onCancel={() => setConfirmDeleteAll(false)}
      />
    </div>
  );
}
