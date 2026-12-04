import {
  ArrowLeft,
  ArrowRightLeft,
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
  Radio,
  Receipt,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { InvitePartnerModal } from '../components/shared/InvitePartnerModal';
import { SettlementModal } from '../components/shared/SettlementModal';
import { SharedExpenseModal } from '../components/shared/SharedExpenseModal';
import { Badge } from '../components/ui/Badge';
import { BottomSheet } from '../components/ui/BottomSheet';
import { Button } from '../components/ui/Button';
import { Select } from '../components/ui/Select';
import { Tabs } from '../components/ui/Tabs';
import { connectSharedTripSocket } from '../services/socketClient';
import { useAuthStore } from '../store/useAuthStore';
import { useSharedTripStore } from '../store/useSharedTripStore';
import {
  dateInputToUtcIso,
  formatUtcDateTime,
  formatUtcToTimezone,
  toDateInputValue,
} from '../utils/dateUtils';
import { formatPaiseToINR, paiseToRupeesInput, rupeesToPaise } from '../utils/formatCurrency';

const SOCKET_EVENTS = [
  'trip:updated',
  'trip:member-joined',
  'trip:member-left',
  'trip:deleted',
  'expense:created',
  'expense:updated',
  'expense:deleted',
  'settlement:created',
  'settlement:updated',
  'budget:updated',
  'member:online',
  'member:offline',
  'member:presence-updated',
];

export function SharedTripDetailPage() {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const currentUser = useAuthStore((state) => state.user);
  const accessToken = useAuthStore((state) => state.accessToken);
  const userTimezone = currentUser?.timezone || 'Asia/Kolkata';

  const {
    dashboard,
    socketConnected,
    presenceByTrip,
    isDetailLoading,
    error,
    fetchDashboard,
    updateSharedTrip,
    deleteSharedTrip,
    removeSharedExpense,
    setSocketConnected,
    setPresenceForTrip,
    applySocketEvent,
  } = useSharedTripStore();

  const [activeTab, setActiveTab] = useState('expenses');
  const [showInvite, setShowInvite] = useState(false);
  const [showEditTrip, setShowEditTrip] = useState(false);
  const [confirmDeleteTrip, setConfirmDeleteTrip] = useState(false);
  const [isMutatingTrip, setIsMutatingTrip] = useState(false);
  const [tripActionError, setTripActionError] = useState('');
  const [editTripForm, setEditTripForm] = useState({
    title: '',
    destination: '',
    startDate: '',
    endDate: '',
    budgetRupees: '',
    status: 'active',
  });
  const [expenseModal, setExpenseModal] = useState({ isOpen: false, expense: null });
  const [settlementTarget, setSettlementTarget] = useState(null);
  const hasConnectedOnceRef = useRef(false);

  useEffect(() => {
    if (tripId) {
      fetchDashboard(tripId);
    }
  }, [tripId, fetchDashboard]);

  useEffect(() => {
    if (!tripId || !accessToken) return undefined;
    const socket = connectSharedTripSocket(accessToken);
    if (!socket) return undefined;

    const joinRoom = () => {
      socket.emit('trip:join-room', { sharedTripId: tripId }, (ack) => {
        if (ack?.ok && ack.presence) {
          setPresenceForTrip(tripId, ack.presence);
        }
      });
    };

    const handleConnect = () => {
      setSocketConnected(true);
      joinRoom();
      if (hasConnectedOnceRef.current) {
        fetchDashboard(tripId);
      }
      hasConnectedOnceRef.current = true;
    };

    const handleDisconnect = () => {
      setSocketConnected(false);
    };

    const eventHandlers = SOCKET_EVENTS.map((eventName) => {
      const handler = (payload) => {
        if (eventName === 'trip:deleted' && String(payload?.sharedTripId) === String(tripId)) {
          navigate('/shared-trips');
          return;
        }
        applySocketEvent(eventName, payload);
      };
      socket.on(eventName, handler);
      return [eventName, handler];
    });

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);

    if (socket.connected) {
      handleConnect();
    }

    return () => {
      socket.emit('trip:leave-room', { sharedTripId: tripId });
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      for (const [eventName, handler] of eventHandlers) {
        socket.off(eventName, handler);
      }
    };
  }, [
    tripId,
    accessToken,
    fetchDashboard,
    navigate,
    setSocketConnected,
    setPresenceForTrip,
    applySocketEvent,
  ]);

  if (isDetailLoading && !dashboard) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-sw-primary" />
      </div>
    );
  }

  if (error && !dashboard) {
    return (
      <div className="space-y-3">
        <Link to="/shared-trips" className="inline-flex items-center gap-1.5 text-sm text-sw-muted hover:text-sw-text">
          <ArrowLeft className="h-4 w-4" /> Back to Shared Trips
        </Link>
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-500">
          {error}
        </div>
      </div>
    );
  }

  if (!dashboard) return null;

  const { trip, members, pendingMembers, summary, expenses, settlements, auditLogs } = dashboard;
  const isOwner = String(trip.createdBy) === String(currentUser?.id);
  const tripPresence = presenceByTrip[String(tripId)] || {};
  const remainingBudgetPaise =
    trip.budgetPaise > 0 ? trip.budgetPaise - (summary.totalTripExpensesPaise || 0) : null;

  const openEditTripModal = () => {
    setTripActionError('');
    setEditTripForm({
      title: trip.title || '',
      destination: trip.destination || '',
      startDate: toDateInputValue(trip.startDate, userTimezone),
      endDate: toDateInputValue(trip.endDate, userTimezone),
      budgetRupees: trip.budgetPaise > 0 ? paiseToRupeesInput(trip.budgetPaise) : '',
      status: trip.status || 'active',
    });
    setShowEditTrip(true);
  };

  const handleSaveTripEdit = async (e) => {
    e.preventDefault();
    setTripActionError('');
    const budgetPaise = editTripForm.budgetRupees ? rupeesToPaise(editTripForm.budgetRupees) : 0;
    if (editTripForm.budgetRupees && budgetPaise === null) {
      setTripActionError('Enter a valid trip budget');
      return;
    }
    setIsMutatingTrip(true);
    try {
      await updateSharedTrip(tripId, {
        title: editTripForm.title.trim(),
        destination: editTripForm.destination.trim(),
        startDate: dateInputToUtcIso(editTripForm.startDate, userTimezone),
        endDate: dateInputToUtcIso(editTripForm.endDate, userTimezone),
        budgetPaise,
        status: editTripForm.status,
      });
      setShowEditTrip(false);
    } catch (err) {
      setTripActionError(err?.message || 'Unable to update shared trip');
    } finally {
      setIsMutatingTrip(false);
    }
  };

  const handleConfirmDeleteTrip = async () => {
    setTripActionError('');
    setIsMutatingTrip(true);
    try {
      await deleteSharedTrip(tripId);
      navigate('/shared-trips', { replace: true });
    } catch (err) {
      setTripActionError(err?.message || 'Unable to delete shared trip');
      setIsMutatingTrip(false);
    }
  };

  return (
    <div className="space-y-5 pb-20 sm:pb-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/shared-trips"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-sw-muted hover:text-sw-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Shared Trips</span>
        </Link>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
            socketConnected
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
              : 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-300'
          }`}
        >
          <Radio className={`h-3 w-3 ${socketConnected ? 'animate-pulse' : ''}`} />
          <span>{socketConnected ? 'Live' : 'Reconnecting...'}</span>
        </span>
      </div>

      {/* Header */}
      <div className="sw-card p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-sw-text first-letter:uppercase sm:text-xl">
                {trip.title}
              </h2>
              <p className="mt-1 text-xs text-sw-muted">
                <span className="capitalize">{trip.destination}</span> &bull;{' '}
                {formatUtcToTimezone(trip.startDate, userTimezone)} &ndash;{' '}
                {formatUtcToTimezone(trip.endDate, userTimezone)}
              </p>
            </div>
            {isOwner && (
              <div className="flex shrink-0 items-center gap-1 sm:hidden">
                <button
                  type="button"
                  onClick={openEditTripModal}
                  aria-label="Edit shared trip"
                  className="rounded-xl p-2 text-sw-muted transition hover:bg-sw-brandSoft hover:text-sw-primary"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteTrip((v) => !v)}
                  aria-label="Delete shared trip"
                  className="rounded-xl p-2 text-sw-muted transition hover:bg-rose-500/10 hover:text-rose-500"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isOwner && (
              <>
                <div className="hidden items-center gap-1 sm:flex">
                  <button
                    type="button"
                    onClick={openEditTripModal}
                    aria-label="Edit shared trip"
                    className="rounded-xl p-2 text-sw-muted transition hover:bg-sw-brandSoft hover:text-sw-primary"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteTrip((v) => !v)}
                    aria-label="Delete shared trip"
                    className="rounded-xl p-2 text-sw-muted transition hover:bg-rose-500/10 hover:text-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowInvite(true)}
                  className="flex-1 whitespace-nowrap sm:flex-initial"
                >
                  <UserPlus className="h-4 w-4 shrink-0" />
                  <span>Invite Partner</span>
                </Button>
              </>
            )}
            <Button
              size="sm"
              onClick={() => setExpenseModal({ isOpen: true, expense: null })}
              className="flex-1 whitespace-nowrap sm:flex-initial"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>Add Expense</span>
            </Button>
          </div>
        </div>

        {confirmDeleteTrip && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2.5">
            <p className="text-xs font-medium text-rose-500">
              Delete &ldquo;{trip.title}&rdquo;? This cannot be undone.
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setConfirmDeleteTrip(false)}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                loading={isMutatingTrip}
                onClick={handleConfirmDeleteTrip}
              >
                Delete Trip
              </Button>
            </div>
          </div>
        )}

        {/* Real-time Member Presence */}
        <div className="mt-3.5 grid grid-cols-1 gap-2 border-t border-sw-border/70 pt-3 sm:grid-cols-2">
          {members.map((member) => {
            const p = tripPresence[String(member.userId)];
            const isOnline =
              Boolean(p?.online) ||
              (String(member.userId) === String(currentUser?.id) && socketConnected);
            const initial = (member.name || 'P').charAt(0).toUpperCase();
            return (
              <div
                key={member.userId}
                className="flex min-w-0 items-center justify-between gap-2 rounded-xl border border-sw-border bg-sw-bg/60 px-3 py-2 text-xs"
              >
                <div className="flex min-w-0 items-center gap-2">
                  {member.avatarUrl ? (
                    <img
                      src={member.avatarUrl}
                      alt={member.name}
                      className="h-6 w-6 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-600 text-[10px] font-bold text-white">
                      {initial}
                    </span>
                  )}
                  <span className="truncate font-medium text-sw-text">{member.name}</span>
                </div>
                <span
                  className={`inline-flex shrink-0 items-center gap-1 text-[11px] font-medium ${
                    isOnline ? 'text-emerald-600 dark:text-emerald-400' : 'text-sw-muted'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isOnline ? 'bg-emerald-500' : 'bg-sw-muted/50'
                    }`}
                  />
                  {isOnline
                    ? 'Online'
                    : p?.lastActiveAt
                      ? formatUtcDateTime(p.lastActiveAt, userTimezone)
                      : 'Offline'}
                </span>
              </div>
            );
          })}
        </div>

        {pendingMembers?.length > 0 && (
          <p className="mt-2 text-xs text-amber-500">
            Pending invite: {pendingMembers.map((p) => p.email).join(', ')}
          </p>
        )}
      </div>

      {/* Dashboard Summary Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="sw-card p-3.5 sm:p-4">
          <p className="text-xs font-medium text-sw-muted">Total Spend</p>
          <p className="mt-1.5 text-lg font-bold text-sw-primary sm:text-xl">
            {formatPaiseToINR(summary.totalTripExpensesPaise)}
          </p>
          <p className="mt-0.5 text-[11px] text-sw-muted">{expenses.length} recorded entries</p>
        </div>

        <div className="sw-card p-3.5 sm:p-4">
          <p className="text-xs font-medium text-sw-muted">Budget Left</p>
          <p
            className={`mt-1.5 text-lg font-bold sm:text-xl ${
              remainingBudgetPaise === null
                ? 'text-sw-text'
                : remainingBudgetPaise < 0
                  ? 'text-rose-500'
                  : 'text-emerald-500'
            }`}
          >
            {remainingBudgetPaise === null
              ? 'No limit'
              : formatPaiseToINR(Math.abs(remainingBudgetPaise))}
          </p>
          <p className="mt-0.5 text-[11px] text-sw-muted">
            {trip.budgetPaise > 0
              ? remainingBudgetPaise < 0
                ? `Over ${formatPaiseToINR(trip.budgetPaise)}`
                : `Of ${formatPaiseToINR(trip.budgetPaise)}`
              : 'No budget set'}
          </p>
        </div>

        <div className="sw-card p-3.5 sm:p-4">
          <p className="text-xs font-medium text-sw-muted">To Settle</p>
          <p
            className={`mt-1.5 text-lg font-bold sm:text-xl ${
              summary.remainingSettlementPaise > 0 ? 'text-amber-500' : 'text-emerald-500'
            }`}
          >
            {formatPaiseToINR(summary.remainingSettlementPaise)}
          </p>
          <p className="mt-0.5 text-[11px] text-sw-muted">
            {summary.remainingSettlementPaise === 0 ? 'All balances settled' : 'Pending balance'}
          </p>
        </div>

        <div className="sw-card p-3.5 sm:p-4">
          <p className="text-xs font-medium text-sw-muted">Who Owes Whom</p>
          {summary.whoOwesWhom.length === 0 ? (
            <>
              <div className="mt-1.5 flex items-center gap-1.5 text-base font-bold text-emerald-500 sm:text-lg">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Settled</span>
              </div>
              <p className="mt-0.5 text-[11px] text-sw-muted">No dues remaining</p>
            </>
          ) : (
            <div className="mt-1.5 space-y-1.5">
              {summary.whoOwesWhom.slice(0, 2).map((s) => (
                <div
                  key={`${s.fromUserId}-${s.toUserId}`}
                  className="flex items-center justify-between gap-1.5"
                >
                  <span className="truncate text-[11px] font-medium text-sw-text">
                    {s.fromName.split(' ')[0]} &rarr; {s.toName.split(' ')[0]}{' '}
                    <strong className="text-sw-primary">{formatPaiseToINR(s.amountPaise)}</strong>
                  </span>
                  <Button
                    size="sm"
                    onClick={() => setSettlementTarget(s)}
                    className="shrink-0 bg-emerald-600 px-2 py-0.5 text-[10px] text-white hover:bg-emerald-700"
                  >
                    Settle
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Individual Contribution Summary */}
      <div className="grid gap-3 sm:grid-cols-2">
        {summary.memberBalances.map((m) => (
          <div key={m.userId} className="sw-card p-3.5 sm:p-4">
            <div className="flex items-center justify-between gap-2.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sw-accentSubtle text-xs font-bold text-sw-primary">
                  {(m.name || 'M').charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-sw-text">{m.name}</p>
                  <p className="truncate text-[11px] text-sw-muted">{m.email}</p>
                </div>
              </div>
              <Badge
                variant={
                  m.netBalancePaise > 0
                    ? 'success'
                    : m.netBalancePaise < 0
                      ? 'danger'
                      : 'success'
                }
                className="shrink-0"
              >
                {m.netBalancePaise > 0
                  ? `Gets ${formatPaiseToINR(m.netBalancePaise)}`
                  : m.netBalancePaise < 0
                    ? `Owes ${formatPaiseToINR(Math.abs(m.netBalancePaise))}`
                    : 'Settled'}
              </Badge>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-sw-border bg-sw-bg/60 px-3 py-2 text-xs">
              <div>
                <span className="text-[11px] text-sw-muted">Paid: </span>
                <span className="font-semibold text-sw-text">{formatPaiseToINR(m.paidPaise)}</span>
              </div>
              <div className="text-right">
                <span className="text-[11px] text-sw-muted">Share: </span>
                <span className="font-semibold text-sw-text">{formatPaiseToINR(m.sharePaise)}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <Tabs
        items={[
          { value: 'expenses', label: `Expenses (${expenses.length})` },
          { value: 'settlements', label: `Settlements (${settlements.length})` },
          { value: 'audit', label: `Audit (${auditLogs.length})` },
        ]}
        value={activeTab}
        onChange={setActiveTab}
        className="w-fit"
      />

      {activeTab === 'expenses' && (
        <div className="sw-card divide-y divide-sw-border">
          {expenses.length === 0 ? (
            <p className="px-4 py-12 text-center text-xs text-sw-muted">
              No shared expenses recorded yet.
            </p>
          ) : (
            expenses.map((exp) => {
              const canMutate =
                isOwner || String(exp.createdBy) === String(currentUser?.id);
              const payerLabel =
                exp.contributions?.length > 1
                  ? exp.contributions
                      .map((c) => `${c.user?.name}: ${formatPaiseToINR(c.amountPaise)}`)
                      .join(' + ')
                  : `Paid by ${exp.paidByUser?.name || 'Member'}`;

              return (
                <div key={exp.id} className="flex items-start justify-between gap-3 px-4 py-3.5">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sw-accentSubtle text-sw-primary">
                      <Receipt className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-sm font-semibold text-sw-text first-letter:uppercase">
                          {exp.title}
                        </p>
                        <Badge variant="purple" className="uppercase">
                          {exp.splitType}
                        </Badge>
                        {exp.isRefund && <Badge variant="success">REFUND</Badge>}
                      </div>
                      <p className="mt-0.5 text-xs text-sw-muted">
                        {payerLabel} &bull; {formatUtcToTimezone(exp.expenseDate, userTimezone)}
                      </p>
                      <p className="mt-1 text-[11px] text-sw-muted">
                        Splits:{' '}
                        {exp.splits
                          .map((s) => `${s.user?.name}: ${formatPaiseToINR(s.amountPaise)}`)
                          .join(' | ')}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`text-sm font-bold ${
                        exp.isRefund ? 'text-emerald-500' : 'text-sw-text'
                      }`}
                    >
                      {exp.isRefund ? '-' : ''}
                      {formatPaiseToINR(exp.totalAmountPaise)}
                    </span>
                    {canMutate && (
                      <>
                        <button
                          type="button"
                          onClick={() => setExpenseModal({ isOpen: true, expense: exp })}
                          aria-label={`Edit ${exp.title}`}
                          className="rounded-lg p-1.5 text-sw-muted transition hover:bg-sw-brandSoft hover:text-sw-primary"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSharedExpense(tripId, exp.id)}
                          aria-label={`Delete ${exp.title}`}
                          className="rounded-lg p-1.5 text-sw-muted transition hover:bg-rose-500/10 hover:text-rose-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {activeTab === 'settlements' && (
        <div className="sw-card divide-y divide-sw-border">
          {settlements.length === 0 ? (
            <p className="px-4 py-12 text-center text-xs text-sw-muted">
              No settlements recorded yet.
            </p>
          ) : (
            settlements.map((st) => (
              <div key={st.id} className="flex items-center justify-between gap-3 px-4 py-3.5">
                <div className="flex items-center gap-2.5">
                  <ArrowRightLeft className="h-4 w-4 text-emerald-500" />
                  <div>
                    <p className="text-sm font-medium text-sw-text">
                      {st.fromUser?.name || 'Member'} paid {st.toUser?.name || 'Member'}
                    </p>
                    <p className="text-xs text-sw-muted">
                      {st.method.toUpperCase()} &bull; {formatUtcDateTime(st.settledAt, userTimezone)}
                      {st.note ? ` • ${st.note}` : ''}
                    </p>
                  </div>
                </div>
                <span className="text-sm font-bold text-emerald-500">
                  {formatPaiseToINR(st.amountPaise)}
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'audit' && (
        <div className="sw-card divide-y divide-sw-border">
          {auditLogs.length === 0 ? (
            <p className="px-4 py-12 text-center text-xs text-sw-muted">
              No audit events recorded yet.
            </p>
          ) : (
            auditLogs.map((log) => {
              const badgeVariant =
                log.action === 'REPAY' ||
                log.action === 'SETTLE' ||
                log.action === 'ACCEPT' ||
                log.action === 'JOIN_BY_CODE'
                  ? 'success'
                  : log.action === 'REJECT' ||
                      log.action === 'DELETE' ||
                      log.action === 'CANCEL' ||
                      log.action === 'INVITE_CODE_REVOKED'
                    ? 'danger'
                    : log.action === 'CREATE' || log.action === 'UPDATE'
                      ? 'purple'
                      : 'neutral';

              return (
                <div key={log.id} className="space-y-1.5 px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={badgeVariant} className="text-[10px] font-semibold">
                      {String(log.action || '').replace(/_/g, ' ')}
                    </Badge>
                    <span className="shrink-0 text-[11px] text-sw-muted">
                      {formatUtcDateTime(log.createdAt, userTimezone)}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-sw-text">{log.summary}</p>
                </div>
              );
            })
          )}
        </div>
      )}

      <InvitePartnerModal
        isOpen={showInvite}
        tripId={tripId}
        tripTitle={trip.title}
        onClose={() => setShowInvite(false)}
      />

      <SharedExpenseModal
        isOpen={expenseModal.isOpen}
        tripId={tripId}
        members={members}
        initialExpense={expenseModal.expense}
        onClose={() => setExpenseModal({ isOpen: false, expense: null })}
      />

      <SettlementModal
        isOpen={Boolean(settlementTarget)}
        tripId={tripId}
        suggestion={settlementTarget}
        onClose={() => setSettlementTarget(null)}
      />

      <BottomSheet
        isOpen={showEditTrip}
        title="Edit Shared Trip"
        subtitle="Update destination, description, dates, budget, or status"
        onClose={() => setShowEditTrip(false)}
      >
        <form onSubmit={handleSaveTripEdit} className="space-y-3.5">
          {tripActionError && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">
              {tripActionError}
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-medium text-sw-muted">Destination</label>
            <input
              type="text"
              value={editTripForm.title}
              onChange={(e) => setEditTripForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g., Sinhagad Fort, Goa"
              className="sw-input w-full px-3.5 py-2.5 text-sm"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-sw-muted">Description</label>
            <input
              type="text"
              value={editTripForm.destination}
              onChange={(e) => setEditTripForm((p) => ({ ...p, destination: e.target.value }))}
              placeholder="e.g., 2 days 1 night trip"
              className="sw-input w-full px-3.5 py-2.5 text-sm"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-sw-muted">Start Date</label>
              <input
                type="date"
                value={editTripForm.startDate}
                onChange={(e) => setEditTripForm((p) => ({ ...p, startDate: e.target.value }))}
                className="sw-input min-w-0 w-full px-3 py-2 text-xs sm:text-sm"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-sw-muted">End Date</label>
              <input
                type="date"
                value={editTripForm.endDate}
                onChange={(e) => setEditTripForm((p) => ({ ...p, endDate: e.target.value }))}
                className="sw-input min-w-0 w-full px-3 py-2 text-xs sm:text-sm"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-sw-muted">
                Trip Budget (₹)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={editTripForm.budgetRupees}
                onChange={(e) => setEditTripForm((p) => ({ ...p, budgetRupees: e.target.value }))}
                placeholder="3200"
                className="sw-input w-full px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-sw-muted">Status</label>
              <Select
                ariaLabel="Trip status"
                value={editTripForm.status}
                onChange={(status) => setEditTripForm((p) => ({ ...p, status }))}
                options={[
                  { value: 'active', label: 'Active' },
                  { value: 'completed', label: 'Completed' },
                ]}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setShowEditTrip(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={isMutatingTrip}>
              Save Changes
            </Button>
          </div>
        </form>
      </BottomSheet>
    </div>
  );
}
