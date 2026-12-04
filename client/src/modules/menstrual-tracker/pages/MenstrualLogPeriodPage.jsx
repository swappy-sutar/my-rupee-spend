import { Calendar, Edit3 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ConfirmationDialog } from '../../../components/ui/ConfirmationDialog';
import { LoadingSkeleton } from '../../../components/ui/LoadingSkeleton';
import { useToastStore } from '../../../store/useToastStore';
import { MenstrualHeader } from '../components/MenstrualHeader';
import { PeriodLogForm } from '../components/PeriodLogForm';
import { PrivacyNotice } from '../components/PrivacyNotice';
import * as menstrualService from '../services/menstrualService';
import { useMenstrualStore } from '../store/useMenstrualStore';
import { formatYmdDisplay, getFlowLabel } from '../utils/cycleUtils';

export function MenstrualLogPeriodPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');
  const prefillStart = searchParams.get('startDate');

  const addToast = useToastStore((s) => s.addToast);
  const { periods, fetchPeriods, createPeriod, updatePeriod, deletePeriod } =
    useMenstrualStore();

  const [initialRecord, setInitialRecord] = useState(
    prefillStart ? { startDate: prefillStart, endDate: '', isOngoing: false } : null
  );
  const [isLoadingRecord, setIsLoadingRecord] = useState(Boolean(editId));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [serverError, setServerError] = useState('');
  const [serverConflictId, setServerConflictId] = useState(null);

  const loadExistingPeriods = useCallback(() => {
    fetchPeriods({ page: 1, limit: 50 });
  }, [fetchPeriods]);

  useEffect(() => {
    loadExistingPeriods();
  }, [loadExistingPeriods]);

  useEffect(() => {
    if (!editId) {
      setInitialRecord(
        prefillStart ? { startDate: prefillStart, endDate: '', isOngoing: false } : null
      );
      setIsLoadingRecord(false);
      return;
    }

    let cancelled = false;
    setIsLoadingRecord(true);
    setServerError('');
    setServerConflictId(null);
    menstrualService
      .getPeriodById(editId)
      .then((res) => {
        if (!cancelled) {
          setInitialRecord(res.data || null);
          setIsLoadingRecord(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setServerError(err?.message || 'Could not load period record.');
          setIsLoadingRecord(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [editId, prefillStart]);

  const handleSubmit = async (payload, options = {}) => {
    setIsSubmitting(true);
    setServerError('');
    setServerConflictId(null);
    try {
      if (editId) {
        await updatePeriod(editId, payload);
        addToast({ type: 'success', message: 'Period record updated.' });
        navigate('/menstrual-tracker');
        return;
      }

      await createPeriod(payload);
      addToast({ type: 'success', message: 'Period record saved.' });
      await loadExistingPeriods();

      if (options.addAnother) {
        options.resetForm?.();
      } else {
        navigate('/menstrual-tracker');
      }
    } catch (err) {
      setServerError(err?.message || 'Unable to save period record.');
      setServerConflictId(err?.details?.conflictingPeriodId || null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateExisting = async (targetId, payload) => {
    setIsSubmitting(true);
    setServerError('');
    setServerConflictId(null);
    try {
      await updatePeriod(targetId, payload);
      addToast({ type: 'success', message: 'Existing period record updated.' });
      await loadExistingPeriods();
      navigate('/menstrual-tracker');
    } catch (err) {
      setServerError(err?.message || 'Unable to update existing period record.');
      setServerConflictId(err?.details?.conflictingPeriodId || null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!editId) return;
    setIsDeleting(true);
    try {
      await deletePeriod(editId);
      addToast({ type: 'success', message: 'Period record deleted.' });
      setShowDeleteConfirm(false);
      navigate('/menstrual-tracker/history');
    } catch (err) {
      setServerError(err?.message || 'Unable to delete period record.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="menstrual-theme mc-shell space-y-5 rounded-3xl p-4 pb-24 sm:p-6 lg:pb-8">
      <MenstrualHeader
        title={editId ? 'Edit Period Log' : 'Log Period'}
        subtitle="Record current or previous cycle start dates, optional end dates, flow, and private notes."
        showLogButton={false}
      />

      {isLoadingRecord ? (
        <LoadingSkeleton count={2} />
      ) : (
        <div className="mx-auto max-w-2xl space-y-4">
          <PeriodLogForm
            initialRecord={initialRecord}
            existingPeriods={periods}
            serverError={serverError}
            serverConflictId={serverConflictId}
            isSubmitting={isSubmitting}
            onSubmit={handleSubmit}
            onUpdateExisting={handleUpdateExisting}
            onRequestDelete={editId ? () => setShowDeleteConfirm(true) : null}
            onCancel={() => navigate(-1)}
          />

          {periods.length > 0 && (
            <div className="mc-card space-y-2.5 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <h3
                  className="text-xs font-bold uppercase tracking-wide sm:text-sm"
                  style={{ color: 'var(--mc-text)' }}
                >
                  Your Logged Periods
                </h3>
                <Link
                  to="/menstrual-tracker/history"
                  className="text-xs font-semibold hover:underline"
                  style={{ color: 'var(--mc-primary)' }}
                >
                  Full History
                </Link>
              </div>
              <div className="space-y-2">
                {periods.slice(0, 6).map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs"
                    style={{ borderColor: 'var(--mc-border)' }}
                  >
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--mc-rose)' }} />
                      <span className="font-semibold" style={{ color: 'var(--mc-text)' }}>
                        {formatYmdDisplay(p.startDate)}
                        {p.endDate ? ` – ${formatYmdDisplay(p.endDate)}` : ' (Start date only / Ongoing)'}
                      </span>
                      {p.flow && (
                        <span className="text-[11px]" style={{ color: 'var(--mc-muted)' }}>
                          • {getFlowLabel(p.flow)}
                        </span>
                      )}
                    </div>
                    <Link
                      to={`/menstrual-tracker/log-period?edit=${p.id}`}
                      className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition hover:opacity-85"
                      style={{ borderColor: 'var(--mc-border)', color: 'var(--mc-primary)' }}
                    >
                      <Edit3 className="h-3 w-3" />
                      <span>Edit</span>
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}

          <PrivacyNotice compact />
        </div>
      )}

      <ConfirmationDialog
        isOpen={showDeleteConfirm}
        title="Delete Period Record?"
        message="This period record will be permanently removed from your cycle history and calculations."
        confirmLabel="Delete Period"
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </div>
  );
}
