import { Search, SlidersHorizontal, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { HabitDetailBottomSheet } from '../../components/personalHabits/HabitDetailBottomSheet';
import { HabitFormModal } from '../../components/personalHabits/HabitFormModal';
import { HabitHeader } from '../../components/personalHabits/HabitHeader';
import { HabitRecordCard } from '../../components/personalHabits/HabitRecordCard';
import { ConfirmationDialog } from '../../components/ui/ConfirmationDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { HABIT_MOODS, HABIT_TIMES } from '../../constants/personalHabitConstants';
import { usePersonalHabitStore } from '../../store/usePersonalHabitStore';

export function PersonalHabitsHistoryPage() {
  const {
    records,
    partner,
    meta,
    filters,
    isLoadingRecords,
    setFilters,
    resetFilters,
    fetchRecords,
    createRecord,
    updateRecord,
    deleteRecord,
  } = usePersonalHabitStore();

  const [showFilters, setShowFilters] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const activeFilterCount =
    (filters.scope && filters.scope !== 'all' ? 1 : 0) +
    (filters.mood ? 1 : 0) +
    (filters.timeOfDay ? 1 : 0);

  useEffect(() => {
    fetchRecords();
  }, [filters, fetchRecords]);

  const handleSave = async (payload) => {
    if (editingRecord) {
      await updateRecord(editingRecord.id, payload);
    } else {
      await createRecord(payload);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteRecord(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-5 pb-6">
      <HabitHeader
        title="Habit History"
        subtitle="Browse & filter your records and shared partner logs"
        showBack
        onAddClick={() => {
          setEditingRecord(null);
          setShowModal(true);
        }}
      />

      {/* Compact Search + Filter Button */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-sw-muted" />
            <input
              type="text"
              placeholder="Search mood, notes, partner..."
              value={filters.search}
              onChange={(e) => setFilters({ search: e.target.value })}
              className="sw-input h-10 w-full rounded-full py-2 pl-10 pr-4 text-xs sm:text-sm"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((prev) => !prev)}
            aria-label="Toggle filters"
            aria-expanded={showFilters}
            className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-2xl border px-3 text-xs font-medium transition ${
              showFilters || activeFilterCount > 0
                ? 'border-sw-primary/60 bg-sw-primary/15 text-sw-primary'
                : 'border-sw-border bg-sw-surface text-sw-muted hover:text-sw-text'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span className="hidden sm:inline">Filters</span>
            {activeFilterCount > 0 && (
              <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-sw-primary px-1 text-[10px] font-bold text-white">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {showFilters && (
          <div className="sw-card space-y-3 p-3.5 sm:p-4">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <select
                value={filters.scope}
                onChange={(e) => setFilters({ scope: e.target.value })}
                className="sw-input py-2 text-xs"
                aria-label="Filter by owner"
              >
                <option value="all">All Shared</option>
                <option value="mine">My Records</option>
                <option value="partner">{partner ? `${partner.name}'s Records` : "Partner's"}</option>
              </select>

              <select
                value={filters.mood}
                onChange={(e) => setFilters({ mood: e.target.value })}
                className="sw-input py-2 text-xs"
                aria-label="Filter by mood"
              >
                <option value="">All Moods</option>
                {HABIT_MOODS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>

              <select
                value={filters.timeOfDay}
                onChange={(e) => setFilters({ timeOfDay: e.target.value })}
                className="sw-input py-2 text-xs"
                aria-label="Filter by time of day"
              >
                <option value="">All Times</option>
                {HABIT_TIMES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            {activeFilterCount > 0 && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => resetFilters()}
                  className="text-xs font-medium text-sw-primary hover:underline"
                >
                  Reset filters
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Records List */}
      {isLoadingRecords ? (
        <div className="space-y-2.5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="sw-card h-20 animate-pulse bg-sw-surface/60" />
          ))}
        </div>
      ) : records.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No matching records"
          description="Try clearing your filters or log a new session."
        />
      ) : (
        <div className="space-y-2.5">
          {records.map((rec) => (
            <HabitRecordCard key={rec.id} record={rec} onClick={setSelectedRecord} />
          ))}
        </div>
      )}

      <HabitDetailBottomSheet
        record={selectedRecord}
        onClose={() => setSelectedRecord(null)}
        onEdit={(rec) => {
          setEditingRecord(rec);
          setShowModal(true);
        }}
        onDelete={(rec) => setDeleteTarget(rec)}
      />

      {/* Pagination */}
      {meta.totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 text-xs text-sw-muted">
          <span>
            Page {meta.page} of {meta.totalPages} ({meta.total} total)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={!meta.hasPrevPage}
              onClick={() => setFilters({ page: meta.page - 1 })}
              className="rounded-lg border border-sw-border px-3 py-1.5 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={!meta.hasNextPage}
              onClick={() => setFilters({ page: meta.page + 1 })}
              className="rounded-lg border border-sw-border px-3 py-1.5 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}

      <HabitFormModal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          setEditingRecord(null);
        }}
        onSubmit={handleSave}
        initialRecord={editingRecord}
        partner={partner}
      />

      <ConfirmationDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Record"
        message="Are you sure you want to delete this habit record? This action cannot be undone."
        confirmLabel="Delete"
        variant="danger"
        isLoading={isDeleting}
      />
    </div>
  );
}
