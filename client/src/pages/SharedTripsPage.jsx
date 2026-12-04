import { Check, HandCoins, KeyRound, Plus, Users, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { InvitePartnerModal } from '../components/shared/InvitePartnerModal';
import { JoinTripModal } from '../components/shared/JoinTripModal';
import { Badge } from '../components/ui/Badge';
import { BottomSheet } from '../components/ui/BottomSheet';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { LoadingSkeleton } from '../components/ui/LoadingSkeleton';
import { PageHeader } from '../components/ui/PageHeader';
import { useAuthStore } from '../store/useAuthStore';
import { useSharedTripStore } from '../store/useSharedTripStore';
import { dateInputToUtcIso, formatUtcToTimezone, toDateInputValue } from '../utils/dateUtils';
import { formatPaiseToINR, rupeesToPaise } from '../utils/formatCurrency';

export function SharedTripsPage() {
  const userTimezone = useAuthStore((state) => state.user?.timezone || 'Asia/Kolkata');
  const currentUserId = useAuthStore((state) => state.user?.id);
  const {
    activeTrips,
    pendingInvitations,
    isLoading,
    error,
    fetchSharedTrips,
    createSharedTrip,
    respondInvitation,
  } = useSharedTripStore();

  const [showCreate, setShowCreate] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [inviteModalTrip, setInviteModalTrip] = useState(null);

  const [title, setTitle] = useState('');
  const [destination, setDestination] = useState('');
  const [startDate, setStartDate] = useState(toDateInputValue(null, userTimezone));
  const [endDate, setEndDate] = useState(toDateInputValue(null, userTimezone));
  const [budgetRupees, setBudgetRupees] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  useEffect(() => {
    fetchSharedTrips();
  }, [fetchSharedTrips]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreateError('');
    if (!title.trim() || !destination.trim()) {
      setCreateError('Title and destination are required');
      return;
    }

    const budgetPaise = budgetRupees.trim() ? rupeesToPaise(budgetRupees) : 0;
    if (budgetRupees.trim() && budgetPaise === null) {
      setCreateError('Enter a valid rupee budget');
      return;
    }

    setCreating(true);
    try {
      const createdTrip = await createSharedTrip({
        title: title.trim(),
        destination: destination.trim(),
        startDate: dateInputToUtcIso(startDate),
        endDate: dateInputToUtcIso(endDate),
        budgetPaise: budgetPaise || 0,
      });
      setShowCreate(false);
      setTitle('');
      setDestination('');
      setBudgetRupees('');
      if (createdTrip?.id) {
        setInviteModalTrip({ id: createdTrip.id, title: createdTrip.title });
      }
    } catch (err) {
      setCreateError(err?.message || 'Unable to create shared trip');
    } finally {
      setCreating(false);
    }
  };

  const ongoingTrips = activeTrips.filter((t) => t.status === 'active');
  const completedTrips = activeTrips.filter((t) => t.status !== 'active');

  const renderTripCard = (trip) => {
    const partners = (trip.members || []).filter((m) => String(m.userId) !== String(currentUserId));
    return (
      <Link key={trip.id} to={`/shared-trips/${trip.id}`} className="sw-card-hover block p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate text-base font-semibold text-sw-text first-letter:uppercase">
              {trip.title}
            </h3>
            <p className="mt-0.5 text-xs text-sw-muted">
              {trip.destination} &bull; {trip.memberCount} member
              {trip.memberCount === 1 ? '' : 's'}
            </p>
            <p className="mt-1 truncate text-[11px] text-sw-muted">
              {partners.length > 0
                ? `Connected with ${partners.map((p) => p.name).join(', ')}`
                : 'Waiting for partner to join'}
            </p>
          </div>
          <Badge variant={trip.status === 'active' ? 'purple' : 'success'} className="capitalize">
            {trip.role}
          </Badge>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-sw-border pt-2.5 text-xs">
          <div>
            <span className="text-sw-muted">Total Spend: </span>
            <span className="font-semibold text-sw-text">
              {formatPaiseToINR(trip.totalTripExpensesPaise || 0)}
            </span>
          </div>
          <span
            className={`font-semibold ${
              trip.remainingSettlementPaise > 0 ? 'text-amber-500' : 'text-emerald-500'
            }`}
          >
            {trip.remainingSettlementPaise > 0
              ? `To settle: ${formatPaiseToINR(trip.remainingSettlementPaise)}`
              : 'All settled'}
          </span>
        </div>
      </Link>
    );
  };

  return (
    <div className="space-y-6 pb-20 sm:pb-6">
      <PageHeader
        title="Shared Trips & Couple Splits"
        subtitle="Collaborate in real time on shared trip budgets, splits, and settlements"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/partner-money"
              className="sw-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
            >
              <HandCoins className="h-4 w-4 text-sw-primary" />
              <span>Partner Money</span>
            </Link>
            <Button variant="secondary" size="sm" onClick={() => setShowJoinModal(true)}>
              <KeyRound className="h-4 w-4" />
              <span>Join Shared Trip</span>
            </Button>
            <Button size="sm" onClick={() => setShowCreate(true)}>
              <Plus className="h-4 w-4" />
              <span>Create Shared Trip</span>
            </Button>
          </div>
        }
      />

      {/* Pending Invitations */}
      {pendingInvitations.length > 0 && (
        <section className="space-y-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
          <h3 className="text-sm font-semibold text-amber-700 dark:text-amber-300">
            Pending Invitations ({pendingInvitations.length})
          </h3>
          <div className="space-y-2">
            {pendingInvitations.map((inv) => (
              <div
                key={inv.id}
                className="sw-card flex flex-wrap items-center justify-between gap-3 p-3.5"
              >
                <div>
                  <p className="text-sm font-semibold text-sw-text first-letter:uppercase">
                    {inv.title}
                  </p>
                  <p className="text-xs text-sw-muted">
                    {inv.destination} &bull; {formatUtcToTimezone(inv.startDate, userTimezone)}{' '}
                    &ndash; {formatUtcToTimezone(inv.endDate, userTimezone)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    onClick={() => respondInvitation(inv.id, 'accept')}
                    className="bg-emerald-600 text-white hover:bg-emerald-700"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Accept</span>
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => respondInvitation(inv.id, 'reject')}
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Reject</span>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-500">
          {error}
        </div>
      )}

      {isLoading ? (
        <LoadingSkeleton variant="card" count={4} />
      ) : activeTrips.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No shared trips yet"
          description="Create a shared trip to get a 6-digit invite code, or join a partner's trip with their code."
        />
      ) : (
        <div className="space-y-6">
          {ongoingTrips.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-sm font-semibold text-sw-text">
                Active Shared Trips ({ongoingTrips.length})
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">{ongoingTrips.map(renderTripCard)}</div>
            </section>
          )}

          {completedTrips.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-sm font-semibold text-sw-muted">
                Completed &amp; Settled Trips ({completedTrips.length})
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">{completedTrips.map(renderTripCard)}</div>
            </section>
          )}
        </div>
      )}

      {/* Create Shared Trip Modal */}
      <BottomSheet
        isOpen={showCreate}
        title="Create Shared Trip"
        onClose={() => setShowCreate(false)}
        maxWidth="sm:max-w-md"
      >
        {createError && (
          <div className="mb-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">
            {createError}
          </div>
        )}

        <form onSubmit={handleCreate} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-medium text-sw-text">Trip Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Goa Anniversary Trip"
              className="sw-input py-2"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-sw-text">Destination</label>
            <input
              type="text"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="e.g., Goa"
              className="sw-input py-2"
              required
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-sw-text">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="sw-input py-2"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-sw-text">End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="sw-input py-2"
                required
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-sw-text">
              Trip Budget (₹, optional)
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={budgetRupees}
              onChange={(e) => setBudgetRupees(e.target.value)}
              placeholder="10000"
              className="sw-input py-2"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setShowCreate(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={creating}>
              Create &amp; Generate Code
            </Button>
          </div>
        </form>
      </BottomSheet>

      <JoinTripModal isOpen={showJoinModal} onClose={() => setShowJoinModal(false)} />

      <InvitePartnerModal
        isOpen={Boolean(inviteModalTrip)}
        tripId={inviteModalTrip?.id}
        tripTitle={inviteModalTrip?.title}
        onClose={() => setInviteModalTrip(null)}
      />
    </div>
  );
}
