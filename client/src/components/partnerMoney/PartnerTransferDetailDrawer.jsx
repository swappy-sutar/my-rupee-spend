import {
  Calendar,
  CheckCircle2,
  CreditCard,
  FileText,
  History,
  Loader2,
  Pencil,
  Tag,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { PAYMENT_METHOD_LABELS } from '../../constants/expenseConstants';
import { isNonRepayableTransferType } from '../../constants/partnerMoneyConstants';
import { useAuthStore } from '../../store/useAuthStore';
import { usePartnerMoneyStore } from '../../store/usePartnerMoneyStore';
import { formatUtcDateTime, formatUtcToTimezone } from '../../utils/dateUtils';
import { formatPaiseToINR } from '../../utils/formatCurrency';
import { Button } from '../ui/Button';
import { Drawer } from '../ui/Drawer';

export function PartnerTransferDetailDrawer({ transferId, onClose, onRecordRepayment, onEdit }) {
  const user = useAuthStore((s) => s.user);
  const userTimezone = user?.timezone || 'Asia/Kolkata';

  const {
    selectedTransfer: transfer,
    selectedRepayments: repayments,
    isDetailLoading,
    fetchTransferDetail,
    deleteTransfer,
  } = usePartnerMoneyStore();

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    setConfirmDelete(false);
    setActionError('');
    if (transferId) {
      fetchTransferDetail(transferId).catch(() => {});
    }
  }, [transferId, fetchTransferDetail]);

  if (!transferId) return null;

  const isLoaded = transfer && transfer.id === transferId;
  const isSender = isLoaded && String(transfer.senderId) === String(user?.id);
  const canRepay =
    isLoaded &&
    !isSender &&
    !isNonRepayableTransferType(transfer.transferType) &&
    (transfer.repaymentStatus === 'PENDING' || transfer.repaymentStatus === 'PARTIALLY_REPAID') &&
    transfer.outstandingPaise > 0;
  const canEditOrDelete = isSender && transfer.repaymentStatus !== 'CANCELLED';

  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    setActionError('');
    try {
      await deleteTransfer(transfer.id);
      setConfirmDelete(false);
      onClose?.();
    } catch (err) {
      setActionError(err?.message || 'Unable to delete transfer');
    } finally {
      setIsDeleting(false);
    }
  };

  const footer = !isLoaded ? null : confirmDelete ? (
    <div className="space-y-2.5">
      <p className="text-xs font-medium text-rose-500">
        Delete &ldquo;{transfer.purpose}&rdquo;? This will remove the transfer record.
      </p>
      <div className="flex gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setConfirmDelete(false)}
          className="flex-1"
        >
          Keep
        </Button>
        <Button
          variant="danger"
          size="sm"
          onClick={handleConfirmDelete}
          isLoading={isDeleting}
          className="flex-1"
        >
          Confirm Delete
        </Button>
      </div>
    </div>
  ) : canRepay || canEditOrDelete ? (
    <div className="flex flex-wrap gap-2">
      {canRepay && (
        <Button
          variant="primary"
          size="sm"
          onClick={() => onRecordRepayment(transfer)}
          className="w-full sm:flex-1"
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>Repay</span>
        </Button>
      )}
      {canEditOrDelete && (
        <>
          <Button
            variant="primary"
            size="sm"
            onClick={() => onEdit?.(transfer)}
            className="flex-1"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Edit</span>
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={() => setConfirmDelete(true)}
            className="px-4"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete</span>
          </Button>
        </>
      )}
    </div>
  ) : null;

  return (
    <Drawer
      isOpen={Boolean(transferId)}
      onClose={onClose}
      title="Transfer Details"
      footer={footer}
      keepNavigationVisible
    >
      {isDetailLoading || !isLoaded ? (
        <div className="flex min-h-[220px] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-sw-primary" />
        </div>
      ) : (
        <div className="space-y-4">
          {actionError && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">
              {actionError}
            </div>
          )}

          {/* Top highlight card */}
          <div className="flex items-start justify-between gap-3 rounded-2xl border border-sw-border bg-sw-brandSoft p-4">
            <div className="min-w-0">
              <h4 className="text-base font-bold text-sw-text first-letter:uppercase">
                {transfer.purpose}
              </h4>
              <p className="mt-0.5 text-xs text-sw-muted">
                {transfer.sender?.name} &rarr; {transfer.receiver?.name}
              </p>
            </div>
            <p className="shrink-0 text-lg font-extrabold text-sw-primary">
              {formatPaiseToINR(transfer.amountPaise)}
            </p>
          </div>

          {/* Key-value details */}
          <dl className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between border-b border-sw-border pb-2.5">
              <dt className="flex items-center gap-2 text-sw-muted">
                <Tag className="h-4 w-4" />
                <span>Type &amp; Status</span>
              </dt>
              <dd className="font-medium text-sw-text">
                {transfer.transferType} &bull; {transfer.repaymentStatus.replace('_', ' ')}
              </dd>
            </div>

            <div className="flex items-center justify-between border-b border-sw-border pb-2.5">
              <dt className="flex items-center gap-2 text-sw-muted">
                <CreditCard className="h-4 w-4" />
                <span>Payment Method</span>
              </dt>
              <dd className="font-medium text-sw-text">
                {PAYMENT_METHOD_LABELS[transfer.paymentMethod] ||
                  transfer.paymentMethod.replace('_', ' ').toUpperCase()}
              </dd>
            </div>

            <div className="flex items-center justify-between border-b border-sw-border pb-2.5">
              <dt className="flex items-center gap-2 text-sw-muted">
                <Calendar className="h-4 w-4" />
                <span>Transfer Date</span>
              </dt>
              <dd className="font-medium text-sw-text">
                {formatUtcToTimezone(transfer.transferDate, userTimezone)}
              </dd>
            </div>

            {transfer.transactionReference && (
              <div className="flex items-center justify-between border-b border-sw-border pb-2.5">
                <dt className="text-sw-muted">Reference</dt>
                <dd className="font-mono text-xs text-sw-text">{transfer.transactionReference}</dd>
              </div>
            )}
          </dl>

          {/* Repayment progress */}
          {transfer.transferType !== 'GIFT' && transfer.repaymentStatus !== 'CANCELLED' && (
            <div className="space-y-2 rounded-2xl border border-sw-border bg-sw-brandSoft p-3.5">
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
              <div className="h-2 w-full overflow-hidden rounded-full bg-sw-bg">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-purple-600 to-emerald-500 transition-all"
                  style={{ width: `${transfer.repaymentProgressPct}%` }}
                />
              </div>
            </div>
          )}

          {/* Notes */}
          {(transfer.notes || transfer.description) && (
            <div>
              <h5 className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-sw-muted">
                <FileText className="h-3.5 w-3.5" />
                <span>Notes</span>
              </h5>
              <p className="rounded-xl border border-sw-border bg-sw-brandSoft p-3 text-sm text-sw-text">
                {transfer.notes || transfer.description}
              </p>
            </div>
          )}

          {/* Repayment History */}
          {transfer.transferType !== 'GIFT' && (
            <div>
              <h5 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-sw-muted">
                <History className="h-3.5 w-3.5" />
                <span>Repayment History ({repayments.length})</span>
              </h5>
              {repayments.length === 0 ? (
                <p className="rounded-xl border border-sw-border bg-sw-brandSoft p-3 text-xs text-sw-muted">
                  No repayments recorded yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {repayments.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between rounded-xl border border-sw-border bg-sw-brandSoft px-3 py-2.5"
                    >
                      <div>
                        <p className="text-xs font-bold text-emerald-500">
                          +{formatPaiseToINR(r.amountPaise)}
                        </p>
                        <p className="text-[11px] text-sw-muted">
                          {formatUtcToTimezone(r.repaymentDate, userTimezone)} &bull;{' '}
                          {PAYMENT_METHOD_LABELS[r.paymentMethod] ||
                            r.paymentMethod.replace('_', ' ').toUpperCase()}
                        </p>
                        {r.notes && <p className="mt-0.5 text-[11px] text-sw-text">{r.notes}</p>}
                      </div>
                      <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-500">
                        VERIFIED
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="pt-1 text-[11px] text-sw-muted">
            <p>Created: {formatUtcDateTime(transfer.createdAt, userTimezone)}</p>
            <p>Updated: {formatUtcDateTime(transfer.updatedAt, userTimezone)}</p>
          </div>
        </div>
      )}
    </Drawer>
  );
}
