import { CheckCircle2, Loader2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuthStore } from '../../store/useAuthStore';
import { usePartnerMoneyStore } from '../../store/usePartnerMoneyStore';
import { toDateInputValue } from '../../utils/dateUtils';
import { formatPaiseToINR, paiseToRupeesInput, rupeesToPaise } from '../../utils/formatCurrency';
import { Select } from '../ui/Select';

const PAYMENT_METHODS = [
  { value: 'upi', label: 'UPI' },
  { value: 'cash', label: 'Cash' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'other', label: 'Other' },
];

export function ReceiveMoneyModal({ isOpen, onClose, transfer }) {
  const userTimezone = useAuthStore((s) => s.user?.timezone || 'Asia/Kolkata');
  const recordRepayment = usePartnerMoneyStore((s) => s.recordRepayment);

  const [amount, setAmount] = useState('');
  const [repaymentDate, setRepaymentDate] = useState(() => toDateInputValue(null, userTimezone));
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [transactionReference, setTransactionReference] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || !transfer) return;
    setError('');
    setAmount(paiseToRupeesInput(transfer.outstandingPaise));
    setRepaymentDate(toDateInputValue(null, userTimezone));
    setTransactionReference('');
    setNotes('');
  }, [isOpen, transfer, userTimezone]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !transfer) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const amountPaise = rupeesToPaise(amount);
    if (!amountPaise) {
      setError('Enter a valid repayment amount greater than ₹0');
      return;
    }
    if (amountPaise > 1_000_000_000) {
      setError('Repayment amount cannot exceed ₹1 Cr');
      return;
    }
    if (amountPaise > transfer.outstandingPaise) {
      setError(
        `Amount cannot exceed outstanding balance of ${formatPaiseToINR(transfer.outstandingPaise)}`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      await recordRepayment(transfer.id, {
        amountPaise,
        repaymentDate,
        paymentMethod,
        transactionReference: transactionReference.trim(),
        notes: notes.trim(),
        idempotencyKey: crypto.randomUUID(),
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Unable to record repayment');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-3xl border border-sw-border bg-sw-surface p-5 shadow-2xl sm:rounded-3xl sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-sw-text">Record Repayment</h3>
            <p className="text-xs text-sw-muted">{transfer.purpose}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-sw-muted hover:bg-sw-bg hover:text-sw-text"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-4 grid grid-cols-3 gap-2 rounded-2xl border border-sw-border bg-sw-bg/70 p-3 text-center">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-sw-muted">Original</p>
            <p className="text-xs font-bold text-sw-text">
              {formatPaiseToINR(transfer.amountPaise)}
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-sw-muted">Repaid</p>
            <p className="text-xs font-bold text-emerald-500">
              {formatPaiseToINR(transfer.totalRepaidPaise)}
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-sw-muted">Outstanding</p>
            <p className="text-xs font-bold text-amber-500">
              {formatPaiseToINR(transfer.outstandingPaise)}
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-medium text-sw-text">Repayment Amount (₹)</label>
              <button
                type="button"
                onClick={() => setAmount(paiseToRupeesInput(transfer.outstandingPaise))}
                className="text-[11px] font-medium text-sw-primary hover:underline"
              >
                Fill full remaining
              </button>
            </div>
            <input
              type="number"
              step="0.01"
              min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="sw-input w-full text-sm"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-sw-text">Repayment Date</label>
              <input
                type="date"
                value={repaymentDate}
                onChange={(e) => setRepaymentDate(e.target.value)}
                className="sw-input w-full text-sm"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-sw-text">Payment Method</label>
              <Select
                ariaLabel="Payment Method"
                value={paymentMethod}
                onChange={(val) => setPaymentMethod(val)}
                options={PAYMENT_METHODS}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-sw-text">
              Transaction Reference (optional)
            </label>
            <input
              type="text"
              value={transactionReference}
              onChange={(e) => setTransactionReference(e.target.value)}
              placeholder="UPI / UTR reference"
              className="sw-input w-full text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-sw-text">Notes (optional)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Second installment"
              className="sw-input w-full text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="sw-btn-secondary px-4 py-2 text-xs">
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="sw-btn-primary inline-flex items-center gap-2 px-5 py-2 text-xs"
            >
              {isSubmitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" />
              )}
              <span>Save Repayment</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
