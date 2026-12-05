import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ConfirmationDialog } from '../../../components/ui/ConfirmationDialog';
import { LoadingSkeleton } from '../../../components/ui/LoadingSkeleton';
import { getSafeToastError, showError, showSuccess } from '../../../utils/toast';
import { MenstrualHeader } from '../components/MenstrualHeader';
import { PrivacyNotice } from '../components/PrivacyNotice';
import { SymptomTracker } from '../components/SymptomTracker';
import { useMenstrualStore } from '../store/useMenstrualStore';
import {
  formatYmdDisplay,
  getFlowLabel,
  getMoodLabel,
  getSymptomLabel,
  getTodayIstYmd,
} from '../utils/cycleUtils';

export function MenstrualSymptomsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const todayYmd = getTodayIstYmd();
  const initialDate = searchParams.get('date') || todayYmd;

  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [serverError, setServerError] = useState('');

  const { symptoms, isLoadingSymptoms, fetchSymptoms, upsertSymptom, deleteSymptom } =
    useMenstrualStore();

  const loadSymptoms = useCallback(() => {
    fetchSymptoms({ page: 1, limit: 31 });
  }, [fetchSymptoms]);

  useEffect(() => {
    loadSymptoms();
  }, [loadSymptoms]);

  const handleDateChange = (nextDate) => {
    setSelectedDate(nextDate);
    if (nextDate) {
      setSearchParams({ date: nextDate }, { replace: true });
    }
  };

  const existingForDate = symptoms.find((s) => s.date === selectedDate) || null;

  const handleSave = async (payload) => {
    setIsSubmitting(true);
    setServerError('');
    const isUpdating = Boolean(existingForDate);
    try {
      await upsertSymptom(payload);
      await loadSymptoms();
      showSuccess(
        isUpdating ? 'Daily symptoms updated successfully.' : 'Daily symptoms saved successfully.'
      );
    } catch (err) {
      const safeMsg = getSafeToastError(err, 'Unable to save daily symptoms.');
      setServerError(safeMsg);
      showError(safeMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!existingForDate) return;
    setIsDeleting(true);
    try {
      await deleteSymptom(existingForDate.id);
      showSuccess('Daily symptom record deleted successfully.');
      setShowDeleteConfirm(false);
    } catch (err) {
      const safeMsg = getSafeToastError(err, 'Unable to delete daily symptom record.');
      setServerError(safeMsg);
      showError(safeMsg);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="menstrual-theme mc-shell space-y-5 rounded-3xl p-4 pb-24 sm:p-6 lg:pb-8">
      <MenstrualHeader
        title="Daily Symptoms"
        subtitle="Track daily physical symptoms, moods, flow, pain, energy, and sleep."
      />

      {serverError && (
        <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-500">
          {serverError}
        </div>
      )}

      <SymptomTracker
        selectedDate={selectedDate}
        onChangeDate={handleDateChange}
        existingRecord={existingForDate}
        isSubmitting={isSubmitting}
        onSave={handleSave}
        onRequestDelete={existingForDate ? () => setShowDeleteConfirm(true) : null}
      />

      <div className="mc-card p-4 sm:p-5">
        <h3 className="mb-3 text-sm font-bold sm:text-base" style={{ color: 'var(--mc-text)' }}>
          Recent Daily Logs
        </h3>

        {isLoadingSymptoms && symptoms.length === 0 ? (
          <LoadingSkeleton variant="list" count={3} />
        ) : symptoms.length === 0 ? (
          <p className="text-xs" style={{ color: 'var(--mc-muted)' }}>
            No daily symptom entries saved yet.
          </p>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {symptoms.slice(0, 12).map((entry) => {
              const isSelected = entry.date === selectedDate;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => handleDateChange(entry.date)}
                  className="rounded-xl border p-3 text-left transition hover:opacity-95"
                  style={{
                    borderColor: isSelected ? 'var(--mc-primary)' : 'var(--mc-border)',
                    backgroundColor: isSelected ? 'var(--mc-lavender)' : 'transparent',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold" style={{ color: 'var(--mc-text)' }}>
                      {formatYmdDisplay(entry.date)}
                    </span>
                    {entry.flow && (
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                        style={{ backgroundColor: 'var(--mc-lavender)', color: 'var(--mc-pink)' }}
                      >
                        {getFlowLabel(entry.flow)}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 truncate text-[11px]" style={{ color: 'var(--mc-muted)' }}>
                    {entry.symptoms.length > 0
                      ? entry.symptoms.map(getSymptomLabel).join(', ')
                      : 'No physical symptoms'}
                  </p>
                  {entry.mood.length > 0 && (
                    <p className="mt-0.5 truncate text-[10px]" style={{ color: 'var(--mc-pink)' }}>
                      Mood: {entry.mood.map(getMoodLabel).join(', ')}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <PrivacyNotice compact />

      <ConfirmationDialog
        isOpen={showDeleteConfirm}
        title="Delete Daily Symptom Log?"
        message={`Remove your symptom entry for ${formatYmdDisplay(selectedDate)}?`}
        confirmLabel="Delete Log"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </div>
  );
}
