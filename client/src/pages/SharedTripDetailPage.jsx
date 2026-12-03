import {
  ArrowLeft,
  ArrowRightLeft,
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { InvitePartnerModal } from '../components/shared/InvitePartnerModal';
import { SettlementModal } from '../components/shared/SettlementModal';
import { SharedExpenseModal } from '../components/shared/SharedExpenseModal';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Tabs } from '../components/ui/Tabs';
import { useAuthStore } from '../store/useAuthStore';
import { useSharedTripStore } from '../store/useSharedTripStore';
import { formatUtcDateTime, formatUtcToTimezone } from '../utils/dateUtils';
import { formatPaiseToINR } from '../utils/formatCurrency';

export function SharedTripDetailPage() {
  const { tripId } = useParams();
  const currentUser = useAuthStore((state) => state.user);
  const userTimezone = currentUser?.timezone || 'Asia/Kolkata';

  const {
    dashboard,
    isDetailLoading,
    error,
    fetchDashboard,
    removeSharedExpense,
  } = useSharedTripStore();

  const [activeTab, setActiveTab] = useState('expenses');
  const [showInvite, setShowInvite] = useState(false);
  const [expenseModal, setExpenseModal] = useState({ isOpen: false, expense: null });
  const [settlementTarget, setSettlementTarget] = useState(null);

  useEffect(() => {
    if (tripId) {
      fetchDashboard(tripId);
    }
  }, [tripId, fetchDashboard]);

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

  return (
    <div className="space-y-5 pb-20 sm:pb-6">
      <Link
        to="/shared-trips"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-sw-muted hover:text-sw-primary"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Shared Trips</span>
      </Link>

      {/* Header */}
      <div className="sw-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-sw-text first-letter:uppercase">{trip.title}</h2>
            <p className="mt-1 text-xs text-sw-muted">
              {trip.destination} &bull; {formatUtcToTimezone(trip.startDate, userTimezone)} &ndash;{' '}
              {formatUtcToTimezone(trip.endDate, userTimezone)}
              {trip.budgetPaise > 0 ? ` • Budget: ${formatPaiseToINR(trip.budgetPaise)}` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isOwner && (
              <Button variant="secondary" size="sm" onClick={() => setShowInvite(true)}>
                <UserPlus className="h-4 w-4" />
                <span>Invite Partner</span>
              </Button>
            )}
            <Button size="sm" onClick={() => setExpenseModal({ isOpen: true, expense: null })}>
              <Plus className="h-4 w-4" />
              <span>Add Shared Expense</span>
            </Button>
          </div>
        </div>

        {pendingMembers?.length > 0 && (
          <p className="mt-2 text-xs text-amber-500">
            Pending invite: {pendingMembers.map((p) => p.email).join(', ')}
          </p>
        )}
      </div>

      {/* Dashboard Summary Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="sw-card p-4">
          <p className="text-xs font-medium text-sw-muted">Total Trip Expenses</p>
          <p className="mt-2 text-2xl font-bold text-sw-text">
            {formatPaiseToINR(summary.totalTripExpensesPaise)}
          </p>
          <p className="mt-1 text-[11px] text-sw-muted">{expenses.length} recorded entries</p>
        </div>

        <div className="sw-card p-4">
          <p className="text-xs font-medium text-sw-muted">Remaining Settlement</p>
          <p
            className={`mt-2 text-2xl font-bold ${
              summary.remainingSettlementPaise > 0 ? 'text-amber-500' : 'text-emerald-500'
            }`}
          >
            {formatPaiseToINR(summary.remainingSettlementPaise)}
          </p>
          <p className="mt-1 text-[11px] text-sw-muted">
            {summary.remainingSettlementPaise === 0 ? 'All balances settled' : 'Pending balance'}
          </p>
        </div>

        <div className="sw-card p-4 sm:col-span-2 lg:col-span-1">
          <p className="text-xs font-medium text-sw-muted">Who Owes Whom</p>
          {summary.whoOwesWhom.length === 0 ? (
            <div className="mt-2 flex items-center gap-1.5 text-sm font-medium text-emerald-500">
              <CheckCircle2 className="h-4 w-4" />
              <span>Settled up!</span>
            </div>
          ) : (
            <div className="mt-2 space-y-2">
              {summary.whoOwesWhom.map((s) => (
                <div key={`${s.fromUserId}-${s.toUserId}`} className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-sw-text">
                    {s.fromName} owes {s.toName}{' '}
                    <strong className="text-sw-primary">{formatPaiseToINR(s.amountPaise)}</strong>
                  </span>
                  <Button
                    size="sm"
                    onClick={() => setSettlementTarget(s)}
                    className="bg-emerald-600 px-2.5 py-1 text-[11px] text-white hover:bg-emerald-700"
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
          <div key={m.userId} className="sw-card p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-sw-text">{m.name}</p>
                <p className="text-xs text-sw-muted">{m.email}</p>
              </div>
              <Badge
                variant={
                  m.netBalancePaise > 0
                    ? 'success'
                    : m.netBalancePaise < 0
                      ? 'danger'
                      : 'neutral'
                }
              >
                {m.netBalancePaise > 0
                  ? `Gets ${formatPaiseToINR(m.netBalancePaise)}`
                  : m.netBalancePaise < 0
                    ? `Owes ${formatPaiseToINR(Math.abs(m.netBalancePaise))}`
                    : 'Settled'}
              </Badge>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-sw-border pt-2.5 text-xs">
              <div>
                <span className="text-sw-muted">Paid: </span>
                <span className="font-semibold text-sw-text">{formatPaiseToINR(m.paidPaise)}</span>
              </div>
              <div>
                <span className="text-sw-muted">Individual Share: </span>
                <span className="font-semibold text-sw-text">{formatPaiseToINR(m.sharePaise)}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <Tabs
        items={[
          { value: 'expenses', label: `Shared Expenses (${expenses.length})` },
          { value: 'settlements', label: `Settlements (${settlements.length})` },
          { value: 'audit', label: `Audit Trail (${auditLogs.length})` },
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
                <div key={exp.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-sw-text first-letter:uppercase">{exp.title}</p>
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
          {auditLogs.map((log) => (
            <div key={log.id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
              <div>
                <Badge variant="neutral" className="mr-2 font-mono">
                  {log.action}
                </Badge>
                <span className="text-sw-text">{log.summary}</span>
              </div>
              <span className="shrink-0 text-sw-muted">
                {formatUtcDateTime(log.createdAt, userTimezone)}
              </span>
            </div>
          ))}
        </div>
      )}

      <InvitePartnerModal
        isOpen={showInvite}
        tripId={tripId}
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
    </div>
  );
}
