import { Flame, Heart, Sparkles, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HabitDetailBottomSheet } from '../../components/personalHabits/HabitDetailBottomSheet';
import { HabitFormModal } from '../../components/personalHabits/HabitFormModal';
import { HabitHeader } from '../../components/personalHabits/HabitHeader';
import { HabitRecordCard } from '../../components/personalHabits/HabitRecordCard';
import { ConfirmationDialog } from '../../components/ui/ConfirmationDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { usePersonalHabitStore } from '../../store/usePersonalHabitStore';

export function PersonalHabitsDashboardPage() {
  const {
    records,
    partner,
    statistics,
    isLoadingRecords,
    error,
    fetchRecords,
    fetchStatistics,
    createRecord,
    updateRecord,
    deleteRecord,
  } = usePersonalHabitStore();

  const [scope, setScope] = useState('all');
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    fetchRecords({ page: 1, limit: 10, scope });
    fetchStatistics({ period: 'this_month', scope });
  }, [scope, fetchRecords, fetchStatistics]);

  const summary = statistics?.summary || {
    totalCount: 0,
    mineCount: 0,
    partnerCount: 0,
    last7DaysCount: 0,
    avgSatisfaction: 0,
  };

  const handleSave = async (payload) => {
    if (editingRecord) {
      await updateRecord(editingRecord.id, payload);
    } else {
      await createRecord(payload);
    }
    await fetchStatistics({ period: 'this_month', scope });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteRecord(deleteTarget.id);
      await fetchStatistics({ period: 'this_month', scope });
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-5 pb-6">
      <HabitHeader
        title="Personal Habits"
        subtitle="Your private solo vibes & naughty partner insights"
        showBack
        backTo="/profile"
        onAddClick={() => {
          setEditingRecord(null);
          setShowModal(true);
        }}
      />

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-500">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => {
              fetchRecords({ page: 1, limit: 10, scope });
              fetchStatistics({ period: 'this_month', scope });
            }}
            className="shrink-0 font-semibold underline hover:opacity-80"
          >
            Retry
          </button>
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rm-card relative overflow-hidden border-pink-500/20 bg-gradient-to-br from-pink-500/15 to-purple-500/5 p-3.5">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium text-sw-muted">This Month</p>
            <Flame className="h-4 w-4 text-pink-400" />
          </div>
          <p className="mt-1.5 text-2xl font-bold text-sw-text">{summary.totalCount}</p>
        </div>

        <div className="rm-card relative overflow-hidden border-violet-500/20 bg-gradient-to-br from-violet-500/15 to-indigo-500/5 p-3.5">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium text-sw-muted">Your Sessions</p>
            <Sparkles className="h-4 w-4 text-violet-400" />
          </div>
          <p className="mt-1.5 text-2xl font-bold text-violet-300">{summary.mineCount}</p>
        </div>

        <div className="rm-card relative overflow-hidden border-rose-500/20 bg-gradient-to-br from-rose-500/15 to-pink-500/5 p-3.5">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium text-sw-muted">
              {partner ? `${partner.name}'s Logs` : "Partner's Logs"}
            </p>
            <Heart className="h-4 w-4 text-pink-400" />
          </div>
          <p className="mt-1.5 text-2xl font-bold text-pink-400">{summary.partnerCount}</p>
        </div>

        <div className="rm-card relative overflow-hidden border-fuchsia-500/20 bg-gradient-to-br from-fuchsia-500/15 to-amber-500/5 p-3.5">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium text-sw-muted">Last 7 Days</p>
            <Zap className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-1.5 text-2xl font-bold text-emerald-400">{summary.last7DaysCount}</p>
        </div>
      </div>

      {/* Scope Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-full border border-pink-500/20 bg-sw-surface/80 p-1">
          {[
            { value: 'all', label: 'All Shared' },
            { value: 'mine', label: 'My Records' },
            { value: 'partner', label: partner ? partner.name : 'Partner' },
          ].map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setScope(item.value)}
              style={
                scope === item.value
                  ? { background: 'linear-gradient(135deg, #DB2777 0%, #9333EA 100%)' }
                  : undefined
              }
              className={`rounded-full px-3.5 py-1 text-xs font-medium transition ${
                scope === item.value
                  ? 'text-white shadow-sm'
                  : 'text-sw-muted hover:text-sw-text'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <Link
          to="/personal-habits/history"
          className="text-xs font-medium text-pink-400 hover:underline"
        >
          View full history &rarr;
        </Link>
      </div>

      {/* Recent Records */}
      {isLoadingRecords ? (
        <div className="space-y-2.5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="sw-card h-20 animate-pulse bg-sw-surface/60" />
          ))}
        </div>
      ) : records.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No sessions logged yet"
          description="Tap Log Session to track your solo wellness mood, timing, and shared partner stats."
          action={
            <button
              type="button"
              onClick={() => {
                setEditingRecord(null);
                setShowModal(true);
              }}
              className="sw-btn-primary rounded-full px-4 py-2 text-xs font-semibold"
            >
              Log First Session
            </button>
          }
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
