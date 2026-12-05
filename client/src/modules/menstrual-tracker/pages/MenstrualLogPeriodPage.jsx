import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { ConfirmationDialog } from '../../../components/ui/ConfirmationDialog';
import { LoadingSkeleton } from '../../../components/ui/LoadingSkeleton';
import { getSafeToastError, showError, showSuccess } from '../../../utils/toast';
import { PeriodLogForm } from '../components/PeriodLogForm';
import * as menstrualService from '../services/menstrualService';
import { useMenstrualStore } from '../store/useMenstrualStore';

export function MenstrualLogPeriodPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');
  const prefillStart = searchParams.get('startDate');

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
        const endDateAddedOrChanged =
          Boolean(payload.endDate) && payload.endDate !== initialRecord?.endDate;
        showSuccess(
          endDateAddedOrChanged
            ? 'Period end date updated successfully.'
            : 'Period updated successfully.'
        );
        navigate('/menstrual-tracker');
        return;
      }

      await createPeriod(payload);
      showSuccess('Period added successfully.');
      await loadExistingPeriods();

      if (options.addAnother) {
        options.resetForm?.();
      } else {
        navigate('/menstrual-tracker');
      }
    } catch (err) {
      const safeMsg = getSafeToastError(err, 'Unable to save period record.');
      setServerError(safeMsg);
      setServerConflictId(err?.details?.conflictingPeriodId || null);
      showError(safeMsg);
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
      showSuccess('Period updated successfully.');
      await loadExistingPeriods();
      navigate('/menstrual-tracker');
    } catch (err) {
      const safeMsg = getSafeToastError(err, 'Unable to update existing period record.');
      setServerError(safeMsg);
      setServerConflictId(err?.details?.conflictingPeriodId || null);
      showError(safeMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!editId) return;
    setIsDeleting(true);
    try {
      await deletePeriod(editId);
      showSuccess('Period deleted successfully.');
      setShowDeleteConfirm(false);
      navigate('/menstrual-tracker/history');
    } catch (err) {
      const safeMsg = getSafeToastError(err, 'Unable to delete period record.');
      setServerError(safeMsg);
      showError(safeMsg);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleClose = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/menstrual-tracker');
    }
  };

  return (
    <>
      <BottomSheet
        isOpen
        title={editId ? 'Edit Period Log' : 'Log Period'}
        onClose={handleClose}
        maxWidth="sm:max-w-xl"
        className="menstrual-theme"
      >
        {isLoadingRecord ? (
          <LoadingSkeleton count={2} />
        ) : (
          <PeriodLogForm
            initialRecord={initialRecord}
            existingPeriods={periods}
            serverError={serverError}
            serverConflictId={serverConflictId}
            isSubmitting={isSubmitting}
            onSubmit={handleSubmit}
            onUpdateExisting={handleUpdateExisting}
            onRequestDelete={editId ? () => setShowDeleteConfirm(true) : null}
            onCancel={handleClose}
          />
        )}
      </BottomSheet>

      <ConfirmationDialog
        isOpen={showDeleteConfirm}
        title="Delete Period Record?"
        message="This period record will be permanently removed from your cycle history and calculations."
        confirmLabel="Delete Period"
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </>
  );
}
