import { useCallback, useEffect, useState } from 'react';
import { ConfirmationDialog } from '../../../components/ui/ConfirmationDialog';
import { LoadingSkeleton } from '../../../components/ui/LoadingSkeleton';
import { useAuthStore } from '../../../store/useAuthStore';
import { getSafeToastError, showError, showSuccess } from '../../../utils/toast';
import { CycleHistory } from '../components/CycleHistory';
import { MenstrualHeader } from '../components/MenstrualHeader';
import { PrivacyNotice } from '../components/PrivacyNotice';
import { useMenstrualStore } from '../store/useMenstrualStore';
import { formatYmdDisplay } from '../utils/cycleUtils';

export function MenstrualHistoryPage() {
  const userGender = useAuthStore((s) => s.user?.gender);
  const isReadOnly = userGender === 'male';
  const { periods, periodsMeta, isLoadingPeriods, error, fetchPeriods, deletePeriod } =
    useMenstrualStore();

  const [search, setSearch] = useState('');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
  const [page, setPage] = useState(1);
  const [targetDelete, setTargetDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadHistory = useCallback(() => {
    const params = { page, limit: 15 };
    if (search.trim()) params.search = search.trim();
    if (month) params.month = Number(month);
    if (year && String(year).length === 4) params.year = Number(year);
    fetchPeriods(params);
  }, [fetchPeriods, page, search, month, year]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleConfirmDelete = async () => {
    if (!targetDelete) return;
    setIsDeleting(true);
    try {
      await deletePeriod(targetDelete.id);
      showSuccess('Period deleted successfully.');
      setTargetDelete(null);
      loadHistory();
    } catch (err) {
      showError(getSafeToastError(err, 'Unable to delete period record.'));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="menstrual-theme mc-shell space-y-5 rounded-3xl p-4 pb-24 sm:p-6 lg:pb-8">
      <MenstrualHeader
        title="Cycle History"
        subtitle="Timeline of your recorded menstrual periods, durations, and cycle lengths."
      />

      {error && (
        <div className="mc-card flex flex-wrap items-center justify-between gap-2 border-rose-500/35 p-4 text-xs text-rose-500">
          <span>{error}</span>
          <button
            type="button"
            onClick={loadHistory}
            className="rounded-lg border border-rose-500/30 px-3 py-1 font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {isLoadingPeriods && periods.length === 0 ? (
        <LoadingSkeleton variant="list" count={4} />
      ) : (
        <CycleHistory
          periods={periods}
          meta={periodsMeta}
          search={search}
          month={month}
          year={year}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          onMonthChange={(val) => {
            setMonth(val);
            setPage(1);
          }}
          onYearChange={(val) => {
            setYear(val);
            setPage(1);
          }}
          onPageChange={setPage}
          onRequestDelete={setTargetDelete}
          isReadOnly={isReadOnly}
        />
      )}

      <PrivacyNotice compact />

      <ConfirmationDialog
        isOpen={Boolean(targetDelete)}
        title="Delete Period Record?"
        message={
          targetDelete
            ? `Permanently delete the period starting ${formatYmdDisplay(targetDelete.startDate)}?`
            : ''
        }
        confirmLabel="Delete Period"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setTargetDelete(null)}
      />
    </div>
  );
}
