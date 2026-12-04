import {
  ArrowLeft,
  Calendar,
  Eye,
  EyeOff,
  Flame,
  Lock,
  MapPin,
  Pencil,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ConfirmationModal } from '../../components/intimacy/ConfirmationModal';
import { IntimacyDashboardHeader } from '../../components/intimacy/IntimacyDashboardHeader';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { LoadingSkeleton } from '../../components/ui/LoadingSkeleton';
import {
  LOCATION_LABELS,
  PRODUCT_LABELS,
  PROTECTION_LABELS,
} from '../../constants/intimacyConstants';
import { useAuthStore } from '../../store/useAuthStore';
import { useIntimacyStore } from '../../store/useIntimacyStore';
import { useToastStore } from '../../store/useToastStore';
import { formatUtcTime, formatUtcToTimezone } from '../../utils/dateUtils';

export function IntimacyRecordDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const userTimezone = useAuthStore((s) => s.user?.timezone || 'Asia/Kolkata');
  const addToast = useToastStore((s) => s.addToast);

  const {
    currentRecord,
    privacySettings,
    privacyPrefs,
    isLoadingRecord,
    error,
    fetchRecordById,
    fetchPrivacySettings,
    deleteRecord,
    toggleSharing,
  } = useIntimacyStore();

  const [revealed, setRevealed] = useState(!privacyPrefs.lockSensitiveRecords);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [confirmShareOpen, setConfirmShareOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [togglingShare, setTogglingShare] = useState(false);

  useEffect(() => {
    fetchRecordById(id);
    fetchPrivacySettings();
  }, [id, fetchRecordById, fetchPrivacySettings]);

  if (isLoadingRecord) {
    return (
      <div className="space-y-5">
        <IntimacyDashboardHeader title="Record Details" showAddButton={false} />
        <LoadingSkeleton count={4} />
      </div>
    );
  }

  if (!currentRecord) {
    return (
      <div className="space-y-5">
        <IntimacyDashboardHeader title="Record Details" showAddButton={false} />
        <EmptyState
          icon={Lock}
          title="Record unavailable"
          description={error || 'This record does not exist or you do not have access.'}
        />
      </div>
    );
  }

  const isShared = currentRecord.visibility === 'shared';
  const isOwner = currentRecord.isOwner !== false;

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteRecord(currentRecord.id);
      addToast({ type: 'success', message: 'Record deleted permanently' });
      navigate('/intimacy/history');
    } catch (err) {
      addToast({ type: 'error', message: err?.message || 'Unable to delete record' });
    } finally {
      setDeleting(false);
      setConfirmDeleteOpen(false);
    }
  };

  const handleToggleSharing = async (nextVisibility) => {
    setTogglingShare(true);
    try {
      await toggleSharing(currentRecord.id, {
        visibility: nextVisibility,
        partnerId:
          currentRecord.partnerId || privacySettings?.partners?.[0]?.partnerId || null,
      });
      addToast({
        type: 'success',
        message: nextVisibility === 'shared' ? 'Record shared with partner' : 'Sharing revoked',
      });
    } catch (err) {
      addToast({ type: 'error', message: err?.message || 'Unable to update sharing' });
    } finally {
      setTogglingShare(false);
      setConfirmShareOpen(false);
    }
  };

  return (
    <div className="space-y-5 pb-24 lg:pb-10">
      <IntimacyDashboardHeader title="Record Details" subtitle="Journal entry overview" showAddButton={false} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/intimacy/history"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-sw-muted hover:text-sw-text"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to History</span>
        </Link>

        <button
          type="button"
          onClick={() => setRevealed((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-sw-border bg-sw-surface px-3 py-1.5 text-xs font-medium text-sw-text hover:border-sw-primary/40"
        >
          {revealed ? <EyeOff className="h-3.5 w-3.5 text-sw-primary" /> : <Eye className="h-3.5 w-3.5 text-sw-primary" />}
          <span>{revealed ? 'Hide Sensitive Details' : 'Reveal Sensitive Details'}</span>
        </button>
      </div>

      {/* Main Timeline Card */}
      <div className="sw-card space-y-5 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-sw-border/70 pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-base font-bold text-sw-text">
                <Calendar className="h-4 w-4 text-sw-primary" />
                <span>{formatUtcToTimezone(currentRecord.recordDate, userTimezone)}</span>
              </span>
              {currentRecord.hasTime && (
                <span className="text-xs text-sw-muted">
                  &bull; {formatUtcTime(currentRecord.recordDate, userTimezone)}
                </span>
              )}
            </div>
            <p className="mt-1 text-[11px] text-sw-muted">
              Created {formatUtcToTimezone(currentRecord.createdAt, userTimezone)}
            </p>
          </div>

          <Badge variant={isShared ? 'purple' : 'default'}>
            <span className="inline-flex items-center gap-1">
              {isShared ? <Users className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
              <span>{isShared ? 'Shared' : 'Private'}</span>
            </span>
          </Badge>
        </div>

        {/* Details Grid */}
        {!revealed ? (
          <div className="rounded-2xl border border-dashed border-sw-primary/40 bg-sw-accentSubtle/40 p-5 text-center">
            <Lock className="mx-auto h-5 w-5 text-sw-primary" />
            <p className="mt-2 text-xs font-semibold text-sw-text">
              Sensitive details are hidden
            </p>
            <p className="mt-0.5 text-[11px] text-sw-muted">
              Tap &ldquo;Reveal Sensitive Details&rdquo; above to view location, protection, products, and notes.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-sw-border bg-sw-bg/50 p-3.5">
                <p className="flex items-center gap-1.5 text-[11px] font-medium text-sw-muted">
                  <Flame className="h-3.5 w-3.5 text-sw-primary" />
                  <span>Rounds</span>
                </p>
                <p className="mt-1.5 text-sm font-semibold text-sw-text">
                  {currentRecord.roundsCount ? `${currentRecord.roundsCount}` : 'Not recorded'}
                </p>
              </div>

              <div className="rounded-2xl border border-sw-border bg-sw-bg/50 p-3.5">
                <p className="flex items-center gap-1.5 text-[11px] font-medium text-sw-muted">
                  <MapPin className="h-3.5 w-3.5 text-sw-primary" />
                  <span>Location</span>
                </p>
                <p className="mt-1.5 truncate text-sm font-semibold text-sw-text">
                  {currentRecord.locationLabel ||
                    (currentRecord.locationType
                      ? LOCATION_LABELS[currentRecord.locationType]
                      : 'Not recorded')}
                </p>
              </div>

              <div className="rounded-2xl border border-sw-border bg-sw-bg/50 p-3.5">
                <p className="flex items-center gap-1.5 text-[11px] font-medium text-sw-muted">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Protection</span>
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {currentRecord.protectionMethods?.length > 0 ? (
                    currentRecord.protectionMethods.map((m) => (
                      <span
                        key={m}
                        className="inline-flex items-center gap-1 rounded-full bg-sw-accentSubtle px-2.5 py-0.5 text-xs font-medium text-sw-primary"
                      >
                        {PROTECTION_LABELS[m] || m}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-sw-muted">Not recorded</span>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-sw-border bg-sw-bg/50 p-3.5">
                <p className="flex items-center gap-1.5 text-[11px] font-medium text-sw-muted">
                  <Sparkles className="h-3.5 w-3.5 text-sw-primary" />
                  <span>Products Used</span>
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {currentRecord.productsUsed?.length > 0 ||
                  currentRecord.customProducts?.length > 0 ? (
                    <>
                      {(currentRecord.productsUsed || []).map((p) => (
                        <span
                          key={p}
                          className="rounded-full border border-sw-border bg-sw-surface px-2.5 py-0.5 text-xs text-sw-text"
                        >
                          {PRODUCT_LABELS[p] || p}
                        </span>
                      ))}
                      {(currentRecord.customProducts || []).map((cp) => (
                        <span
                          key={cp}
                          className="rounded-full border border-sw-primary/30 bg-sw-accentSubtle px-2.5 py-0.5 text-xs text-sw-primary"
                        >
                          {cp}
                        </span>
                      ))}
                    </>
                  ) : (
                    <span className="text-xs text-sw-muted">None recorded</span>
                  )}
                </div>
              </div>
            </div>

            {currentRecord.experienceRating && (
              <div className="flex items-center justify-between rounded-2xl border border-sw-border bg-sw-bg/50 px-3.5 py-3">
                <span className="text-xs font-medium text-sw-muted">Experience Rating</span>
                <div className="flex items-center gap-1 text-sw-primary">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={`h-4 w-4 ${
                        n <= currentRecord.experienceRating ? 'fill-current' : 'text-sw-border'
                      }`}
                    />
                  ))}
                  <span className="ml-1.5 text-xs font-semibold text-sw-text">
                    {currentRecord.experienceRating}/5
                  </span>
                </div>
              </div>
            )}

            {currentRecord.notes && (
              <div className="rounded-2xl border border-sw-border bg-sw-bg/60 p-3.5">
                <p className="text-[11px] font-medium uppercase tracking-wider text-sw-muted">
                  Personal Notes
                </p>
                <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-sw-text">
                  {currentRecord.notes}
                </p>
              </div>
            )}

            {currentRecord.tags?.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {currentRecord.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-sw-border bg-sw-bg/50 px-2.5 py-0.5 text-xs text-sw-muted"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Owner Actions */}
        {isOwner && (
          <div className="grid grid-cols-2 gap-2 border-t border-sw-border/70 pt-4 sm:flex sm:flex-wrap sm:justify-end">
            <button
              type="button"
              disabled={togglingShare}
              onClick={() =>
                isShared ? handleToggleSharing('private') : setConfirmShareOpen(true)
              }
              className="sw-btn-secondary inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs"
            >
              {isShared ? <Lock className="h-3.5 w-3.5" /> : <Users className="h-3.5 w-3.5" />}
              <span>{isShared ? 'Revoke Sharing' : 'Share with Partner'}</span>
            </button>

            <Link
              to={`/intimacy/records/${currentRecord.id}/edit`}
              className="sw-btn-secondary inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit Record</span>
            </Link>

            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-500 transition hover:bg-rose-500/20 sm:col-span-1"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete Record</span>
            </button>
          </div>
        )}
      </div>

      <ConfirmationModal
        isOpen={confirmDeleteOpen}
        title="Delete Journal Record?"
        message="This record will be permanently deleted for you and any shared partner. This action cannot be undone."
        confirmLabel="Delete Record"
        isLoading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />

      <ConfirmationModal
        isOpen={confirmShareOpen}
        title="Share This Record?"
        message="Only your mutually consenting connected partner will be able to view this record."
        confirmLabel="Enable Sharing"
        isDestructive={false}
        isLoading={togglingShare}
        onConfirm={() => handleToggleSharing('shared')}
        onCancel={() => setConfirmShareOpen(false)}
      />
    </div>
  );
}
