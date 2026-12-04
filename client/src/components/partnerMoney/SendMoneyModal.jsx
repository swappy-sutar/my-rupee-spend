import { Loader2, Send, UserPlus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { usePartnerMoneyStore } from '../../store/usePartnerMoneyStore';
import { rupeesToPaise } from '../../utils/formatCurrency';

const TRANSFER_TYPES = [
  { value: 'LOAN', label: 'Loan (Repayable)' },
  { value: 'GIFT', label: 'Gift (No Repayment)' },
  { value: 'SUPPORT', label: 'Support (Optional Return)' },
  { value: 'ADVANCE', label: 'Advance (For Expenses)' },
];

const PAYMENT_METHODS = [
  { value: 'upi', label: 'UPI' },
  { value: 'cash', label: 'Cash' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'other', label: 'Other' },
];

function todayYmd() {
  return new Date().toISOString().slice(0, 10);
}

export function SendMoneyModal({ isOpen, onClose, initialPartnerId = '' }) {
  const { partners, sendMoney, connectPartner } = usePartnerMoneyStore();

  const [receiverId, setReceiverId] = useState(initialPartnerId);
  const [amount, setAmount] = useState('');
  const [transferDate, setTransferDate] = useState(todayYmd());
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
    if (initialPartnerId) {
      setReceiverId(initialPartnerId);
    } else if (partners.length > 0 && !receiverId) {
      setReceiverId(partners[0].id);
    }
    setShowConnectForm(partners.length === 0);
  }, [isOpen, initialPartnerId, partners, receiverId]);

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
    if (!purpose.trim()) {
      setError('Please enter a purpose for this transfer');
      return;
    }

    setIsSubmitting(true);
    try {
      await sendMoney({
        receiverId,
        amountPaise,
        transferDate,
        transferType,
        purpose: purpose.trim(),
        paymentMethod,
        transactionReference: transactionReference.trim(),
        expectedRepaymentDate:
          transferType !== 'GIFT' && expectedRepaymentDate ? expectedRepaymentDate : null,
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
      onClose();
    } catch (err) {
      setError(err?.message || 'Unable to record money transfer');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-sw-border bg-sw-surface p-5 shadow-2xl sm:rounded-3xl sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-sw-text">Send Money to Partner</h3>
            <p className="text-xs text-sw-muted">
              Record a loan, gift, support, or expense advance
            </p>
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
            <select
              value={receiverId}
              onChange={(e) => setReceiverId(e.target.value)}
              className="sw-input w-full text-sm"
              required
            >
              <option value="">Select partner</option>
              {partners.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.email})
                </option>
              ))}
            </select>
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
              <select
                value={transferType}
                onChange={(e) => setTransferType(e.target.value)}
                className="sw-input w-full text-sm"
              >
                {TRANSFER_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-sw-text">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="sw-input w-full text-sm"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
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
            {transferType !== 'GIFT' && (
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
              <span>Record Transfer</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
