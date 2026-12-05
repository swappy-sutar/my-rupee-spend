import { ArrowLeft, Ban, CheckCircle2, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ReceiveMoneyModal } from '../components/partnerMoney/ReceiveMoneyModal';
import { ConfirmationDialog } from '../components/ui/ConfirmationDialog';
import { isNonRepayableTransferType } from '../constants/partnerMoneyConstants';
import { useAuthStore } from '../store/useAuthStore';
import { usePartnerMoneyStore } from '../store/usePartnerMoneyStore';
import { formatPaiseToINR } from '../utils/formatCurrency';

export function PartnerTransferDetailPage() {
  const { id } = useParams();
  const currentUserId = useAuthStore((s) => s.user?.id);
  const {
    selectedTransfer: transfer,
    selectedRepayments: repayments,
    isDetailLoading,
    fetchTransferDetail,
    cancelTransfer,
    subscribeRealtime,
  } = usePartnerMoneyStore();

  const [showRepayModal, setShowRepayModal] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    if (id) fetchTransferDetail(id).catch(() => {});
    const unsubscribe = subscribeRealtime();
    return () => unsubscribe();
  }, [id, fetchTransferDetail, subscribeRealtime]);

  if (isDetailLoading || !transfer) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-sw-primary" />
      </div>
    );
  }

  const isSender = String(transfer.senderId) === String(currentUserId);
  const canRepay =
    !isSender &&
    !isNonRepayableTransferType(transfer.transferType) &&
    (transfer.repaymentStatus === 'PENDING' || transfer.repaymentStatus === 'PARTIALLY_REPAID') &&
    transfer.outstandingPaise > 0;
  const canCancel =
    isSender && transfer.totalRepaidPaise === 0 && transfer.repaymentStatus !== 'CANCELLED';

  const handleCancel = async () => {
    setActionError('');
    setIsCancelling(true);
    try {
      await cancelTransfer(transfer.id, 'Cancelled by sender');
      setShowCancelConfirm(false);
    } catch (err) {
      setActionError(err?.message || 'Unable to cancel transfer');
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/partner-money"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-sw-muted hover:text-sw-text"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Partner Money</span>
        </Link>
        <span className="rounded-full border border-purple-500/30 bg-sw-accentSubtle px-3 py-1 text-[11px] font-semibold text-sw-primary">
          {transfer.transferType} &bull; {transfer.repaymentStatus.replace('_', ' ')}
        </span>
      </div>

      {actionError && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">
          {actionError}
        </div>
      )}

      <div className="sw-card p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-sw-text">{transfer.purpose}</h1>
            <p className="mt-1 text-xs text-sw-muted">
              {transfer.sender?.name} &rarr; {transfer.receiver?.name} &bull;{' '}
              {new Date(transfer.transferDate).toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'long',
                year: 'numeric',
              })}
            </p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-sw-primary">
              {formatPaiseToINR(transfer.amountPaise)}
            </p>
            <p className="text-xs text-sw-muted">
              {transfer.paymentMethod.replace('_', ' ').toUpperCase()}
              {transfer.transactionReference ? ` • Ref: ${transfer.transactionReference}` : ''}
            </p>
          </div>
        </div>

        {!isNonRepayableTransferType(transfer.transferType) && transfer.repaymentStatus !== 'CANCELLED' && (
          <div className="space-y-2 rounded-2xl border border-sw-border bg-sw-bg/60 p-4">
            <div className="flex justify-between text-xs">
              <span className="text-sw-muted">
                Repaid:{' '}
                <strong className="text-emerald-500">
                  {formatPaiseToINR(transfer.totalRepaidPaise)}
                </strong>
              </span>
              <span className="text-sw-muted">
                Outstanding:{' '}
                <strong className="text-amber-500">
                  {formatPaiseToINR(transfer.outstandingPaise)}
                </strong>
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-sw-surface">
              <div
                className="h-full rounded-full bg-gradient-to-r from-purple-600 to-emerald-500"
                style={{ width: `${transfer.repaymentProgressPct}%` }}
              />
            </div>
          </div>
        )}

        {transfer.notes && (
          <p className="rounded-xl border border-sw-border bg-sw-bg/40 p-3 text-xs text-sw-muted">
            {transfer.notes}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2">
          {canCancel && (
            <button
              type="button"
              disabled={isCancelling}
              onClick={() => setShowCancelConfirm(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-medium text-rose-500 hover:bg-rose-500/20"
            >
              <Ban className="h-3.5 w-3.5" />
              <span>Cancel Transfer</span>
            </button>
          )}
          {canRepay && (
            <button
              type="button"
              onClick={() => setShowRepayModal(true)}
              className="sw-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Record Repayment</span>
            </button>
          )}
        </div>
      </div>

      {/* Repayment Ledger */}
      <div className="sw-card p-5 space-y-3">
        <h2 className="text-sm font-bold text-sw-text">
          Repayment History ({repayments.length})
        </h2>
        {repayments.length === 0 ? (
          <p className="text-xs text-sw-muted">No repayments recorded yet.</p>
        ) : (
          <div className="divide-y divide-sw-border">
            {repayments.map((r) => (
              <div key={r.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="text-sm font-semibold text-emerald-500">
                    +{formatPaiseToINR(r.amountPaise)}
                  </p>
                  <p className="text-[11px] text-sw-muted">
                    {new Date(r.repaymentDate).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}{' '}
                    &bull; {r.paymentMethod.replace('_', ' ').toUpperCase()}
                    {r.transactionReference ? ` • Ref: ${r.transactionReference}` : ''}
                  </p>
                  {r.notes && <p className="mt-0.5 text-xs text-sw-text">{r.notes}</p>}
                </div>
                <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-500">
                  VERIFIED
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <ReceiveMoneyModal
        isOpen={showRepayModal}
        transfer={transfer}
        onClose={() => setShowRepayModal(false)}
      />

      <ConfirmationDialog
        isOpen={showCancelConfirm}
        title="Cancel Transfer"
        message={`Are you sure you want to cancel "${transfer.purpose}"? This will zero out any outstanding balance and notify your partner.`}
        confirmLabel="Cancel Transfer"
        isLoading={isCancelling}
        onCancel={() => setShowCancelConfirm(false)}
        onConfirm={handleCancel}
      />
    </div>
  );
}
