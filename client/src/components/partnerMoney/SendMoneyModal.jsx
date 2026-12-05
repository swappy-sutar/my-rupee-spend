import { Loader2, Send, UserPlus } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  isNonRepayableTransferType,
  PARTNER_TRANSFER_TYPES,
} from '../../constants/partnerMoneyConstants';
import { useAuthStore } from '../../store/useAuthStore';
import { usePartnerMoneyStore } from '../../store/usePartnerMoneyStore';
import { toDateInputValue } from '../../utils/dateUtils';
import { paiseToRupeesInput, rupeesToPaise } from '../../utils/formatCurrency';
import { BottomSheet } from '../ui/BottomSheet';
import { Select } from '../ui/Select';

const PAYMENT_METHODS = [
  { value: 'upi', label: 'UPI' },
  { value: 'cash', label: 'Cash' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'other', label: 'Other' },
];

function todayYmd() {
  return new Date().toISOString().slice(0, 10);
}

export function SendMoneyModal({
  isOpen,
  onClose,
  initialPartnerId = '',
  initialTransfer = null,
}) {
  const userTimezone = useAuthStore((state) => state.user?.timezone || 'Asia/Kolkata');
  const { partners, sendMoney, updateTransfer, connectPartner } = usePartnerMoneyStore();
  const isEditing = Boolean(initialTransfer);

  const [receiverId, setReceiverId] = useState(initialPartnerId);
  const [amount, setAmount] = useState('');
  const [transferDate, setTransferDate] = useState(() => toDateInputValue(null, userTimezone));
  const [transferType, setTransferType] = useState('LOAN');
  const [purpose, setPurpose] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [transactionReference, setTransactionReference] = useState('');
  const [expectedRepaymentDate, setExpectedRepaymentDate] = useState('');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');

  const [connectEmail, setConnectEmail] = useState('');
  const [showConnectForm, setShowConnectForm] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialTransfer) {
      setReceiverId(initialTransfer.receiverId || '');
      setAmount(paiseToRupeesInput(initialTransfer.amountPaise));
      setTransferDate(
        initialTransfer.transferDate
          ? toDateInputValue(initialTransfer.transferDate, userTimezone)
          : toDateInputValue(null, userTimezone)
      );
      setTransferType(initialTransfer.transferType || 'LOAN');
      setPurpose(initialTransfer.purpose || '');
      setPaymentMethod(initialTransfer.paymentMethod || 'upi');
      setTransactionReference(initialTransfer.transactionReference || '');
      setExpectedRepaymentDate(
        initialTransfer.expectedRepaymentDate
          ? toDateInputValue(initialTransfer.expectedRepaymentDate, userTimezone)
          : ''
      );
      setDescription(initialTransfer.description || '');
      setNotes(initialTransfer.notes || '');
      setShowConnectForm(false);
      return;
    }

    setTransferDate(toDateInputValue(null, userTimezone));
    if (initialPartnerId) {
      setReceiverId(initialPartnerId);
    } else if (partners.length > 0) {
      setReceiverId((prev) => prev || partners[0].id);
    }
    setShowConnectForm(partners.length === 0);
  }, [isOpen, initialPartnerId, initialTransfer, partners, userTimezone]);

  if (!isOpen) return null;

  const handleConnect = async (e) => {
    e.preventDefault();
    if (!connectEmail.trim()) return;
    setError('');
    setIsConnecting(true);
    try {
      const res = await connectPartner(connectEmail.trim());
      if (res?.partner?.id) {
        setReceiverId(res.partner.id);
      }
      setConnectEmail('');
      setShowConnectForm(false);
    } catch (err) {
      setError(err?.message || 'Unable to connect partner');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const amountPaise = rupeesToPaise(amount);
    if (!receiverId) {
      setError('Please select a connected partner');
      return;
    }
    if (!amountPaise) {
      setError('Enter a valid amount greater than ₹0');
      return;
    }
    if (amountPaise > 1_000_000_000) {
      setError('Amount cannot exceed ₹1 Cr per transfer');
      return;
    }
    if (!purpose.trim()) {
      setError('Please enter a purpose for this transfer');
      return;
    }

    setIsSubmitting(true);
    try {
      if (isEditing) {
        await updateTransfer(initialTransfer.id, {
          amountPaise,
          transferDate,
          transferType,
          purpose: purpose.trim(),
          paymentMethod,
          transactionReference: transactionReference.trim(),
          expectedRepaymentDate:
            !isNonRepayableTransferType(transferType) && expectedRepaymentDate
              ? expectedRepaymentDate
              : null,
          description: description.trim(),
          notes: notes.trim(),
        });
      } else {
        await sendMoney({
          receiverId,
          amountPaise,
          transferDate,
          transferType,
          purpose: purpose.trim(),
          paymentMethod,
          transactionReference: transactionReference.trim(),
          expectedRepaymentDate:
            !isNonRepayableTransferType(transferType) && expectedRepaymentDate
              ? expectedRepaymentDate
              : null,
          description: description.trim(),
          notes: notes.trim(),
          idempotencyKey: crypto.randomUUID(),
        });
        setAmount('');
        setPurpose('');
        setTransactionReference('');
        setExpectedRepaymentDate('');
        setDescription('');
        setNotes('');
      }
      onClose();
    } catch (err) {
      setError(err?.message || 'Unable to record money transfer');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Partner Transfer' : 'Send Money to Partner'}
      subtitle={
        isEditing
          ? 'Update transfer details or notes'
          : 'Record a loan, gift, support, advance, or saving'
      }
      maxWidth="sm:max-w-lg"
    >

        {error && (
          <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">
            {error}
          </div>
        )}

        {showConnectForm && (
          <form
            onSubmit={handleConnect}
            className="mb-4 rounded-2xl border border-purple-500/25 bg-sw-accentSubtle/40 p-3.5 space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-sw-primary">
                <UserPlus className="h-3.5 w-3.5" />
                Connect Partner by Email
              </span>
              {partners.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowConnectForm(false)}
                  className="text-[11px] text-sw-muted hover:text-sw-text"
                >
                  Cancel
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <input
                type="email"
                value={connectEmail}
                onChange={(e) => setConnectEmail(e.target.value)}
                placeholder="partner@example.com"
                className="sw-input flex-1 text-xs"
                required
              />
              <button
                type="submit"
                disabled={isConnecting}
                className="sw-btn-primary inline-flex items-center gap-1.5 px-3 py-2 text-xs"
              >
                {isConnecting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Connect'}
              </button>
            </div>
          </form>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-medium text-sw-text">Partner</label>
              {!showConnectForm && (
                <button
                  type="button"
                  onClick={() => setShowConnectForm(true)}
                  className="text-[11px] font-medium text-sw-primary hover:underline"
                >
                  + Connect another partner
                </button>
              )}
            </div>
            <Select
              ariaLabel="Partner"
              value={receiverId}
              onChange={(val) => setReceiverId(val)}
              disabled={isEditing}
              placeholder="Select partner"
              options={partners.map((p) => ({
                value: p.id,
                label: p.name,
              }))}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-sw-text">Amount (₹)</label>
              <input
                type="number"
                step="0.01"
                min="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="5000"
                className="sw-input w-full text-sm"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-sw-text">Date</label>
              <input
                type="date"
                value={transferDate}
                onChange={(e) => setTransferDate(e.target.value)}
                className="sw-input w-full text-sm"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-sw-text">
                Transaction Type
              </label>
              <Select
                ariaLabel="Transaction Type"
                value={transferType}
                onChange={(val) => setTransferType(val)}
                options={PARTNER_TRANSFER_TYPES}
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
            <label className="mb-1 block text-xs font-medium text-sw-text">Purpose</label>
            <input
              type="text"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="e.g. Personal expenses, Rent, Emergency"
              maxLength={160}
              className="sw-input w-full text-sm"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-sw-text">
                Transaction Reference (optional)
              </label>
              <input
                type="text"
                value={transactionReference}
                onChange={(e) => setTransactionReference(e.target.value)}
                placeholder="UPI / UTR ref"
                maxLength={120}
                className="sw-input w-full text-sm"
              />
            </div>
            {!isNonRepayableTransferType(transferType) && (
              <div>
                <label className="mb-1 block text-xs font-medium text-sw-text">
                  Expected Repayment Date
                </label>
                <input
                  type="date"
                  value={expectedRepaymentDate}
                  onChange={(e) => setExpectedRepaymentDate(e.target.value)}
                  className="sw-input w-full text-sm"
                />
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-sw-text">
              Description / Notes (optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Additional notes..."
              maxLength={500}
              className="sw-input w-full text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="sw-btn-secondary px-4 py-2 text-xs">
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !receiverId}
              className="sw-btn-primary inline-flex items-center gap-2 px-5 py-2 text-xs"
            >
              {isSubmitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              <span>{isEditing ? 'Save Changes' : 'Record Transfer'}</span>
            </button>
          </div>
        </form>
    </BottomSheet>
  );
}
