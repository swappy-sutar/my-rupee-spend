import { Check, KeyRound, Plus, Users, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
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
  const {
    activeTrips,
    pendingInvitations,
    isLoading,
    error,
    fetchSharedTrips,
    createSharedTrip,
    respondInvitation,
    joinByToken,
  } = useSharedTripStore();

  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [destination, setDestination] = useState('');
  const [startDate, setStartDate] = useState(toDateInputValue(null, userTimezone));
  const [endDate, setEndDate] = useState(toDateInputValue(null, userTimezone));
  const [budgetRupees, setBudgetRupees] = useState('');
  const [partnerEmail, setPartnerEmail] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  const [tokenInput, setTokenInput] = useState('');
  const [joinError, setJoinError] = useState('');
  const [joining, setJoining] = useState(false);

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
      await createSharedTrip({
        title: title.trim(),
        destination: destination.trim(),
        startDate: dateInputToUtcIso(startDate),
        endDate: dateInputToUtcIso(endDate),
        budgetPaise: budgetPaise || 0,
        partnerEmail: partnerEmail.trim() || undefined,
      });
      setShowCreate(false);
      setTitle('');
      setDestination('');
      setBudgetRupees('');
      setPartnerEmail('');
    } catch (err) {
      setCreateError(err?.message || 'Unable to create shared trip');
    } finally {
      setCreating(false);
    }
  };

  const handleJoinToken = async (e) => {
    e.preventDefault();
    if (!tokenInput.trim()) return;
    setJoinError('');
    setJoining(true);
    try {
      await joinByToken(tokenInput.trim());
      setTokenInput('');
    } catch (err) {
      setJoinError(err?.message || 'Invalid or expired invite token');
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="space-y-6 pb-20 sm:pb-6">
      <PageHeader
        title="Shared Trips & Couple Splits"
        subtitle="Manage shared trip budgets, partner contributions, splits, and settlements"
        actions={
          <Button size="sm" onClick={() => setShowCreate(true)}>
            <Plus className="h-4 w-4" />
            <span>New Shared Trip</span>
          </Button>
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
                  <p className="text-sm font-semibold text-sw-text first-letter:uppercase">{inv.title}</p>
                  <p className="text-xs text-sw-muted">
                    {inv.destination} &bull; {formatUtcToTimezone(inv.startDate, userTimezone)} &ndash;{' '}
                    {formatUtcToTimezone(inv.endDate, userTimezone)}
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

      {/* Join via Invite Token */}
      <form
        onSubmit={handleJoinToken}
        className="sw-card flex flex-col gap-2 p-4 sm:flex-row sm:items-center"
      >
        <div className="relative flex-1">
          <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-sw-muted" />
          <input
            type="text"
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value)}
            placeholder="Have an invite token? Paste it here to join a partner's trip..."
            className="sw-input py-2 pl-10"
          />
        </div>
        <Button
          variant="secondary"
          type="submit"
          isLoading={joining}
          disabled={!tokenInput.trim()}
        >
          Join Trip
        </Button>
      </form>
      {joinError && <p className="text-xs text-rose-500">{joinError}</p>}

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
          description="Create a shared trip and invite your partner by email or secure link."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {activeTrips.map((trip) => (
            <Link
              key={trip.id}
              to={`/shared-trips/${trip.id}`}
              className="sw-card-hover block p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="truncate text-base font-semibold text-sw-text first-letter:uppercase">{trip.title}</h3>
                  <p className="mt-0.5 text-xs text-sw-muted">
                    {trip.destination} &bull; {trip.memberCount} member
                    {trip.memberCount === 1 ? '' : 's'}
                  </p>
                </div>
                <Badge variant="purple" className="capitalize">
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
          ))}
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

          <div className="grid gap-3 sm:grid-cols-2">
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
            <div>
              <label className="mb-1 block text-xs font-medium text-sw-text">
                Partner Email (optional)
              </label>
              <input
                type="email"
                value={partnerEmail}
                onChange={(e) => setPartnerEmail(e.target.value)}
                placeholder="partner@example.com"
                className="sw-input py-2"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setShowCreate(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={creating}>
              Create Trip
            </Button>
          </div>
        </form>
      </BottomSheet>
    </div>
  );
}
