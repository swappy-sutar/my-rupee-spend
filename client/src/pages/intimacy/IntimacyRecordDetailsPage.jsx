import {
  ArrowLeft,
  Calendar,
  Eye,
  EyeOff,
  Flame,
  Heart,
  Loader2,
  Lock,
  MapPin,
  Pencil,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ConfirmationModal } from '../../components/intimacy/ConfirmationModal';
import { RomanceHeader } from '../../components/intimacy/RomanceHeader';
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

const MOOD_LABELS = {
  1: 'Sweet & Quick',
  2: 'Cozy Vibes',
  3: 'Sparks Flying ✨',
  4: 'Hot & Steamy 🔥',
  5: 'Unforgettable Night 💜',
};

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
    submitPartnerReview,
    subscribeRealtime,
  } = useIntimacyStore();

  const [revealed, setRevealed] = useState(!privacyPrefs.lockSensitiveRecords);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [confirmShareOpen, setConfirmShareOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [togglingShare, setTogglingShare] = useState(false);
  const [reviewRating, setReviewRating] = useState(null);
  const [reviewNote, setReviewNote] = useState('');
  const [savingReview, setSavingReview] = useState(false);

  useEffect(() => {
    fetchRecordById(id);
    fetchPrivacySettings();
    const unsub = subscribeRealtime(() => fetchRecordById(id));
    return () => unsub();
  }, [id, fetchRecordById, fetchPrivacySettings, subscribeRealtime]);

  useEffect(() => {
    if (currentRecord?.partnerReview) {
      setReviewRating(currentRecord.partnerReview.rating ?? null);
      setReviewNote(currentRecord.partnerReview.note || '');
    } else {
      setReviewRating(null);
      setReviewNote('');
    }
  }, [currentRecord?.id, currentRecord?.partnerReview]);

  if (isLoadingRecord) {
    return (
      <div className="intimacy-romance-theme rm-shell space-y-5 rounded-3xl p-4 sm:p-6">
        <RomanceHeader title="Memory Details" showAddButton={false} />
        <LoadingSkeleton count={4} />
      </div>
    );
  }

  if (!currentRecord) {
    return (
      <div className="intimacy-romance-theme rm-shell space-y-5 rounded-3xl p-4 sm:p-6">
        <RomanceHeader title="Memory Details" showAddButton={false} />
        <EmptyState
          icon={Lock}
          title="Memory unavailable"
          description={error || 'This memory does not exist or you do not have access.'}
        />
      </div>
    );
  }

  const isShared = currentRecord.visibility === 'shared';
  const isOwner = currentRecord.isOwner !== false;

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewRating && !reviewNote.trim()) {
      addToast({ type: 'error', message: 'Pick a heart rating or write a short note' });
      return;
    }
    setSavingReview(true);
    try {
      await submitPartnerReview(currentRecord.id, {
        rating: reviewRating,
        note: reviewNote.trim() || null,
      });
      addToast({ type: 'success', message: 'Your review has been shared ✨' });
    } catch (err) {
      addToast({ type: 'error', message: err?.message || 'Unable to save review' });
    } finally {
      setSavingReview(false);
    }
  };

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
    <div className="intimacy-romance-theme rm-shell space-y-5 rounded-3xl p-4 pb-24 sm:p-6 lg:pb-10">
      <RomanceHeader title="Memory Details" subtitle="Sealed in your private journal" showAddButton={false} />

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
      <div className="sw-card overflow-hidden p-5">
        <div className="-mx-5 -mt-5 mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-sw-border/70 bg-gradient-to-r from-purple-600/15 via-fuchsia-500/10 to-rose-500/15 px-5 py-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-sw-accentSubtle text-rose-500 shadow-sm">
              <Heart className="h-5 w-5 fill-current" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-base font-bold text-sw-text">
                  <Calendar className="h-4 w-4 text-sw-primary" />
                  <span>
                    {formatUtcToTimezone(currentRecord.recordDate, userTimezone)}
                    {currentRecord.endDate
                      ? ` – ${formatUtcToTimezone(currentRecord.endDate, userTimezone)}`
                      : ''}
                  </span>
                </span>
                {currentRecord.hasTime && (
                  <span className="text-xs text-sw-muted">
                    &bull; {formatUtcTime(currentRecord.recordDate, userTimezone)}
                  </span>
                )}
              </div>
              <p className="mt-1 text-[11px] text-sw-muted">
                {isShared ? 'Our shared spark ✨' : 'Private little secret 🔒'} &bull; Logged{' '}
                {formatUtcToTimezone(currentRecord.createdAt, userTimezone)}
              </p>
            </div>
          </div>

          <Badge variant={isShared ? 'purple' : 'default'}>
            <span className="inline-flex items-center gap-1">
              {isShared ? <Users className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
              <span>{isShared ? 'Shared' : 'Private'}</span>
            </span>
          </Badge>
        </div>

        <div className="space-y-5">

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
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-sw-border bg-sw-bg/50 p-3.5">
                <p className="flex items-center gap-1.5 text-[11px] font-medium text-sw-muted">
                  <Flame className="h-3.5 w-3.5 text-rose-500" />
                  <span>Rounds</span>
                </p>
                <p className="mt-1.5 text-sm font-semibold text-sw-text">
                  {currentRecord.roundsCount !== null && currentRecord.roundsCount !== undefined
                    ? `${currentRecord.roundsCount} round${
                        currentRecord.roundsCount === 1 ? '' : 's'
                      }${currentRecord.roundsCount >= 2 ? ' 🔥' : ''}`
                    : 'Not recorded'}
                </p>
                {currentRecord.dailyRounds?.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {currentRecord.dailyRounds.map((dr) => {
                      const dayLabel = new Intl.DateTimeFormat('en-IN', {
                        timeZone: 'UTC',
                        day: '2-digit',
                        month: 'short',
                      }).format(new Date(`${dr.date}T00:00:00Z`));
                      return (
                        <span
                          key={dr.date}
                          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 py-1 text-xs"
                          style={{
                            borderColor: 'var(--rm-border)',
                            backgroundColor: 'rgba(244, 114, 182, 0.12)',
                            color: 'var(--rm-text)',
                          }}
                        >
                          <span style={{ color: 'var(--rm-muted)' }}>{dayLabel}:</span>
                          <strong style={{ color: 'var(--rm-pink)' }}>
                            {dr.rounds} round{dr.rounds === 1 ? '' : 's'}
                          </strong>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-sw-border bg-sw-bg/50 p-3.5">
                <p className="flex items-center gap-1.5 text-[11px] font-medium text-sw-muted">
                  <MapPin className="h-3.5 w-3.5 text-sw-primary" />
                  <span>Secret Spot</span>
                </p>
                <p className="mt-1.5 break-words text-sm font-semibold text-sw-text">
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
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sw-primary/25 bg-gradient-to-r from-purple-500/10 to-rose-500/10 px-3.5 py-3">
                <div>
                  <span className="text-xs font-medium text-sw-muted">The Vibe</span>
                  <p className="text-xs font-semibold text-sw-text">
                    {MOOD_LABELS[currentRecord.experienceRating] || `${currentRecord.experienceRating}/5`}
                  </p>
                </div>
                <div className="flex items-center gap-1 text-rose-500">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Heart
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
              <div className="rounded-2xl border border-sw-border border-l-4 border-l-rose-400/70 bg-sw-bg/60 p-3.5">
                <p className="text-[11px] font-medium uppercase tracking-wider text-sw-muted">
                  Whispered Note
                </p>
                <p className="mt-1.5 whitespace-pre-wrap text-sm italic leading-relaxed text-sw-text">
                  &ldquo;{currentRecord.notes}&rdquo;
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

            {/* Partner Review Section (Shared Records Only) */}
            {isShared && (
              <div className="rounded-2xl border border-sw-primary/25 bg-gradient-to-br from-purple-500/10 via-fuchsia-500/5 to-rose-500/10 p-4">
                {!isOwner ? (
                  <form onSubmit={handleReviewSubmit} className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-sw-text">
                          Your Review &amp; Vibe ✨
                        </p>
                        <p className="text-[11px] text-sw-muted">
                          Let your partner know how this moment felt for you
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setReviewRating(reviewRating === n ? null : n)}
                            aria-label={`Rate ${n} out of 5`}
                            className={`rounded-lg p-1 transition ${
                              Number(reviewRating || 0) >= n
                                ? 'text-rose-500'
                                : 'text-sw-muted/40 hover:text-rose-400'
                            }`}
                          >
                            <Heart
                              className={`h-4.5 w-4.5 ${
                                Number(reviewRating || 0) >= n ? 'fill-current' : ''
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    {reviewRating && (
                      <p className="text-[11px] font-semibold text-sw-primary">
                        {MOOD_LABELS[reviewRating]}
                      </p>
                    )}

                    <textarea
                      rows={2}
                      value={reviewNote}
                      onChange={(e) => setReviewNote(e.target.value)}
                      maxLength={1000}
                      placeholder="Leave a sweet or flirty note for your partner..."
                      className="sw-input w-full py-2 text-xs sm:text-sm"
                    />

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={savingReview}
                        className="sw-btn-primary inline-flex items-center justify-center gap-1.5 px-4 py-1.5 text-xs disabled:opacity-60"
                      >
                        {savingReview && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        <span>
                          {savingReview
                            ? 'Sending...'
                            : currentRecord.partnerReview
                            ? 'Update Review'
                            : 'Send Review'}
                        </span>
                      </button>
                    </div>
                  </form>
                ) : currentRecord.partnerReview ? (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-sw-text">
                          Partner&apos;s Review 💜
                        </p>
                        {currentRecord.partnerReview.rating && (
                          <p className="text-[11px] font-semibold text-sw-primary">
                            {MOOD_LABELS[currentRecord.partnerReview.rating] ||
                              `${currentRecord.partnerReview.rating}/5`}
                          </p>
                        )}
                      </div>
                      {currentRecord.partnerReview.rating && (
                        <div className="flex items-center gap-1 text-rose-500">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <Heart
                              key={n}
                              className={`h-4 w-4 ${
                                n <= currentRecord.partnerReview.rating
                                  ? 'fill-current'
                                  : 'text-sw-border'
                              }`}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                    {currentRecord.partnerReview.note && (
                      <p className="whitespace-pre-wrap text-sm italic text-sw-text">
                        &ldquo;{currentRecord.partnerReview.note}&rdquo;
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2 text-xs text-sw-muted">
                    <span>Partner hasn&apos;t left a review yet ✨</span>
                    <span className="text-[11px] text-sw-primary">
                      They can rate &amp; react from their view
                    </span>
                  </div>
                )}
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
