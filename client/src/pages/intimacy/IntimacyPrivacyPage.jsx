import { ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ConfirmationModal } from '../../components/intimacy/ConfirmationModal';
import { PrivacySettingsPanel } from '../../components/intimacy/PrivacySettingsPanel';
import { RomanceHeader } from '../../components/intimacy/RomanceHeader';
import { LoadingSkeleton } from '../../components/ui/LoadingSkeleton';
import { listIntimacyRecords } from '../../services/intimacyService';
import { useAuthStore } from '../../store/useAuthStore';
import { useIntimacyStore } from '../../store/useIntimacyStore';
import { useToastStore } from '../../store/useToastStore';
import { formatUtcToTimezone, toDateInputValue } from '../../utils/dateUtils';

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
      a.download = `intimacy-journal-export-${toDateInputValue(null, userTimezone)}.json`;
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
    <div className="intimacy-romance-theme rm-shell space-y-5 rounded-3xl p-4 pb-24 sm:p-6 lg:pb-10">
      <RomanceHeader
        title="Privacy Settings"
        subtitle="Manage consent, preview sealing, and complete data ownership"
        showAddButton={false}
      />

      {isLoadingPrivacy ? (
        <LoadingSkeleton count={4} />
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

          <section className="rm-card space-y-3 p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-pink-400" />
              <h2 className="text-sm font-semibold" style={{ color: 'var(--rm-text)' }}>
                Privacy &amp; Access Log
              </h2>
            </div>
            <p className="text-[11px]" style={{ color: 'var(--rm-muted)' }}>
              Only action types and timestamps are logged. Notes and locations are never stored in logs.
            </p>

            {(privacySettings?.auditLogs || []).length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--rm-muted)' }}>
                No privacy activity recorded yet.
              </p>
            ) : (
              <div
                className="divide-y rounded-2xl border bg-black/10"
                style={{ borderColor: 'var(--rm-border)' }}
              >
                {privacySettings.auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                  >
                    <span className="font-medium" style={{ color: 'var(--rm-text)' }}>
                      {log.action.replace(/_/g, ' ')}
                    </span>
                    <span className="text-[11px]" style={{ color: 'var(--rm-muted)' }}>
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
