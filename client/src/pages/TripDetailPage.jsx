import { ArrowLeft, Calendar, Loader2, Navigation, Pencil, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ActivityFormModal } from '../components/trips/ActivityFormModal';
import { TripActivityTimeline } from '../components/trips/TripActivityTimeline';
import { TripExpenseBreakdown } from '../components/trips/TripExpenseBreakdown';
import { TripExpenseModal } from '../components/trips/TripExpenseModal';
import { TripFormModal } from '../components/trips/TripFormModal';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Tabs } from '../components/ui/Tabs';
import { useAuthStore } from '../store/useAuthStore';
import { useTripStore } from '../store/useTripStore';
import { formatUtcToTimezone } from '../utils/dateUtils';
import { formatPaiseToINR } from '../utils/formatCurrency';

export function TripDetailPage() {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const userTimezone = useAuthStore((state) => state.user?.timezone || 'Asia/Kolkata');

  const {
    activeTrip,
    activities,
    tripExpensesData,
    isDetailLoading,
    error,
    fetchTripDetail,
    deleteTrip,
    deleteActivity,
    unlinkExpense,
  } = useTripStore();

  const [activeTab, setActiveTab] = useState('timeline');
  const [showEditTrip, setShowEditTrip] = useState(false);
  const [activityModal, setActivityModal] = useState({ isOpen: false, activity: null });
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [confirmDeleteTrip, setConfirmDeleteTrip] = useState(false);
  const [deletingTrip, setDeletingTrip] = useState(false);

  useEffect(() => {
    if (tripId) {
      fetchTripDetail(tripId);
    }
  }, [tripId, fetchTripDetail]);

  const handleDeleteTrip = async () => {
    setDeletingTrip(true);
    try {
      await deleteTrip(tripId);
      navigate('/trips', { replace: true });
    } finally {
      setDeletingTrip(false);
    }
  };

  if (isDetailLoading && !activeTrip) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-sw-primary" />
      </div>
    );
  }

  if (error && !activeTrip) {
    return (
      <div className="space-y-3">
        <Link to="/trips" className="inline-flex items-center gap-1.5 text-sm text-sw-muted hover:text-sw-text">
          <ArrowLeft className="h-4 w-4" /> Back to Trips
        </Link>
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-500">
          {error}
        </div>
      </div>
    );
  }

  if (!activeTrip) return null;

  return (
    <div className="space-y-5 pb-20 sm:pb-6">
      <Link
        to="/trips"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-sw-muted hover:text-sw-primary"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Travel History</span>
      </Link>

      {/* Trip Overview Card */}
      <div className="sw-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-semibold text-sw-text first-letter:uppercase">{activeTrip.title}</h2>
              <Badge variant="purple" className="capitalize">
                {activeTrip.status}
              </Badge>
            </div>
            <p className="mt-1 text-sm text-sw-muted">
              {activeTrip.startLocation} &rarr; {activeTrip.destination} &bull;{' '}
              <span className="capitalize">{activeTrip.purpose}</span> ({activeTrip.transportType})
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-sw-muted">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {formatUtcToTimezone(activeTrip.startDate, userTimezone)} &ndash;{' '}
                {formatUtcToTimezone(activeTrip.endDate, userTimezone)}
              </span>
              {activeTrip.totalDistanceKm > 0 && (
                <span className="inline-flex items-center gap-1">
                  <Navigation className="h-3.5 w-3.5" />
                  {activeTrip.totalDistanceKm} km
                </span>
              )}
              <span className="font-semibold text-sw-text">
                Total Spend: {formatPaiseToINR(tripExpensesData.totalAmountPaise || 0)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => setShowEditTrip(true)}>
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit</span>
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => setConfirmDeleteTrip((prev) => !prev)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete</span>
            </Button>
          </div>
        </div>

        {activeTrip.description && (
          <p className="mt-3 text-sm text-sw-muted">{activeTrip.description}</p>
        )}

        {confirmDeleteTrip && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-500">
            <span>
              Delete this trip? Your original financial expense records will remain safely preserved
              in your Expenses ledger.
            </span>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" onClick={() => setConfirmDeleteTrip(false)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                isLoading={deletingTrip}
                onClick={handleDeleteTrip}
              >
                Confirm Delete
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Tabs + Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          items={[
            { value: 'timeline', label: `Activity Timeline (${activities.length})` },
            { value: 'expenses', label: `Trip Expenses (${tripExpensesData.expenses?.length || 0})` },
          ]}
          value={activeTab}
          onChange={setActiveTab}
        />

        {activeTab === 'timeline' ? (
          <Button
            size="sm"
            onClick={() => setActivityModal({ isOpen: true, activity: null })}
          >
            <Plus className="h-4 w-4" />
            <span>Add Activity</span>
          </Button>
        ) : (
          <Button size="sm" onClick={() => setShowExpenseModal(true)}>
            <Plus className="h-4 w-4" />
            <span>Add / Link Expense</span>
          </Button>
        )}
      </div>

      {activeTab === 'timeline' ? (
        <TripActivityTimeline
          activities={activities}
          onEdit={(act) => setActivityModal({ isOpen: true, activity: act })}
          onDelete={(actId) => deleteActivity(tripId, actId)}
        />
      ) : (
        <TripExpenseBreakdown
          data={tripExpensesData}
          onUnlink={(expenseId) => unlinkExpense(tripId, expenseId)}
        />
      )}

      <TripFormModal
        isOpen={showEditTrip}
        initialTrip={activeTrip}
        onClose={() => setShowEditTrip(false)}
      />

      <ActivityFormModal
        isOpen={activityModal.isOpen}
        tripId={tripId}
        initialActivity={activityModal.activity}
        tripExpenses={tripExpensesData.expenses || []}
        onClose={() => setActivityModal({ isOpen: false, activity: null })}
      />

      <TripExpenseModal
        isOpen={showExpenseModal}
        tripId={tripId}
        onClose={() => setShowExpenseModal(false)}
      />
    </div>
  );
}
