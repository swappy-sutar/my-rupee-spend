import { useEffect, useState } from 'react';
import { useSharedTripStore } from '../../store/useSharedTripStore';
import { formatPaiseToINR, paiseToRupeesInput, rupeesToPaise } from '../../utils/formatCurrency';
import { BottomSheet } from '../ui/BottomSheet';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';

export function SettlementModal({ isOpen, tripId, suggestion = null, onClose }) {
  const settleBalance = useSharedTripStore((state) => state.settleBalance);

  const [amountRupees, setAmountRupees] = useState('');
  const [method, setMethod] = useState('upi');
  const [note, setNote] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen && suggestion) {
      setError('');
      setAmountRupees(paiseToRupeesInput(suggestion.amountPaise));
      setMethod('upi');
      setNote('');
      setIdempotencyKey(
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `settle_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
      );
    }
  }, [isOpen, suggestion]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!suggestion) return;
    setError('');
    const amountPaise = rupeesToPaise(amountRupees);
    if (!amountPaise) {
      setError('Enter a valid settlement amount (> 0)');
      return;
    }
    if (amountPaise > 100_000_000_00) {
      setError('Settlement amount cannot exceed ₹100 Cr');
      return;
    }
    if (suggestion.amountPaise > 0 && amountPaise > suggestion.amountPaise) {
      setError(`Amount cannot exceed remaining balance (${formatPaiseToINR(suggestion.amountPaise)})`);
      return;
    }

    setSaving(true);
    try {
      await settleBalance(tripId, {
        fromUserId: suggestion.fromUserId,
        toUserId: suggestion.toUserId,
        amountPaise,
        method,
        note,
        idempotencyKey,
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Unable to record settlement');
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet
      isOpen={Boolean(isOpen && suggestion)}
      title="Record Settlement"
      onClose={onClose}
      maxWidth="sm:max-w-md"
    >
      {suggestion && (
        <>
          <div className="mb-4 rounded-xl border border-sw-border bg-sw-brandSoft p-3.5 text-sm">
            <p className="font-medium text-sw-text">
              {suggestion.fromName} &rarr; {suggestion.toName}
            </p>
            <p className="mt-1 text-xs text-sw-muted">
              Suggested remaining balance: {formatPaiseToINR(suggestion.amountPaise)}
            </p>
          </div>

          {error && (
            <div className="mb-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="st-amount" className="mb-1 block text-xs font-medium text-sw-text">
                  Amount (₹)
                </label>
                <input
                  id="st-amount"
                  type="text"
                  inputMode="decimal"
                  value={amountRupees}
                  onChange={(e) => setAmountRupees(e.target.value)}
                  className="sw-input py-2"
                />
              </div>

              <div>
                <label htmlFor="st-method" className="mb-1 block text-xs font-medium text-sw-text">
                  Payment method
                </label>
                <Select
                  id="st-method"
                  value={method}
                  onChange={setMethod}
                  options={[
                    { value: 'upi', label: 'UPI' },
                    { value: 'cash', label: 'Cash' },
                    { value: 'bank_transfer', label: 'Bank Transfer' },
                    { value: 'other', label: 'Other' },
                  ]}
                />
              </div>
            </div>

            <div>
              <label htmlFor="st-note" className="mb-1 block text-xs font-medium text-sw-text">
                Note / UTR reference (optional)
              </label>
              <input
                id="st-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g., GPay UPI ref"
                className="sw-input py-2"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="submit"
                isLoading={saving}
                className="bg-emerald-600 text-white hover:bg-emerald-700"
              >
                Confirm Settlement
              </Button>
            </div>
          </form>
        </>
      )}
    </BottomSheet>
  );
}
