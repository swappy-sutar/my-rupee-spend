import { useEffect, useState } from 'react';
import { PAYMENT_METHODS } from '../../constants/expenseConstants';
import { useAuthStore } from '../../store/useAuthStore';
import { useSharedTripStore } from '../../store/useSharedTripStore';
import { dateInputToUtcIso, toDateInputValue } from '../../utils/dateUtils';
import { paiseToRupeesInput, rupeesToPaise } from '../../utils/formatCurrency';
import { BottomSheet } from '../ui/BottomSheet';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { Tabs } from '../ui/Tabs';

export function SharedExpenseModal({
  isOpen,
  tripId,
  members = [],
  initialExpense = null,
  onClose,
}) {
  const currentUser = useAuthStore((state) => state.user);
  const userTimezone = currentUser?.timezone || 'Asia/Kolkata';
  const { addSharedExpense, editSharedExpense } = useSharedTripStore();

  const isEditing = Boolean(initialExpense?.id);

  const [title, setTitle] = useState('');
  const [amountRupees, setAmountRupees] = useState('');
  const [categoryName, setCategoryName] = useState('Travel');
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [expenseDate, setExpenseDate] = useState(toDateInputValue(null, userTimezone));
  const [isRefund, setIsRefund] = useState(false);

  const [splitType, setSplitType] = useState('equal');
  const [useMultiContrib, setUseMultiContrib] = useState(false);
  const [paidBy, setPaidBy] = useState('');
  const [contribMap, setContribMap] = useState({});
  const [pctMap, setPctMap] = useState({});
  const [fixedMap, setFixedMap] = useState({});

  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError('');

    const equalPct = members.length > 0 ? (100 / members.length).toFixed(2) : '100';
    const nextPct = {};
    const nextFixed = {};
    const nextContrib = {};

    for (const m of members) {
      nextPct[m.userId] = equalPct;
      nextFixed[m.userId] = '';
      nextContrib[m.userId] = '';
    }

    if (initialExpense) {
      setTitle(initialExpense.title || '');
      setAmountRupees(paiseToRupeesInput(initialExpense.totalAmountPaise));
      setCategoryName(initialExpense.categoryName || 'Travel');
      setPaymentMethod(initialExpense.paymentMethod || 'upi');
      setExpenseDate(toDateInputValue(initialExpense.expenseDate, userTimezone));
      setIsRefund(Boolean(initialExpense.isRefund));
      setSplitType(initialExpense.splitType || 'equal');
      setPaidBy(initialExpense.paidBy || currentUser?.id || '');

      if (initialExpense.contributions?.length > 1) {
        setUseMultiContrib(true);
        for (const c of initialExpense.contributions) {
          nextContrib[c.userId] = paiseToRupeesInput(c.amountPaise);
        }
      } else {
        setUseMultiContrib(false);
      }

      for (const s of initialExpense.splits || []) {
        if (s.shareBasisPoints !== null && s.shareBasisPoints !== undefined) {
          nextPct[s.userId] = (s.shareBasisPoints / 100).toFixed(2);
        }
        nextFixed[s.userId] = paiseToRupeesInput(s.amountPaise);
      }
    } else {
      setTitle('');
      setAmountRupees('');
      setCategoryName('Travel');
      setPaymentMethod('upi');
      setExpenseDate(toDateInputValue(null, userTimezone));
      setIsRefund(false);
      setSplitType('equal');
      setUseMultiContrib(false);
      setPaidBy(currentUser?.id || members[0]?.userId || '');
    }

    setPctMap(nextPct);
    setFixedMap(nextFixed);
    setContribMap(nextContrib);
  }, [isOpen, initialExpense, members, currentUser?.id, userTimezone]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const totalAmountPaise = rupeesToPaise(amountRupees);
    if (!title.trim() || !totalAmountPaise) {
      setError('Enter a valid title and rupee amount (> 0)');
      return;
    }

    let contributions;
    if (useMultiContrib) {
      contributions = members.map((m) => ({
        userId: m.userId,
        amountPaise: contribMap[m.userId] ? rupeesToPaise(contribMap[m.userId]) || 0 : 0,
      }));
      const sumContrib = contributions.reduce((s, c) => s + c.amountPaise, 0);
      if (sumContrib !== totalAmountPaise) {
        setError('Participant contributions must sum to the total expense amount');
        return;
      }
    }

    let splits = [];
    if (splitType === 'percentage') {
      splits = members.map((m) => ({
        userId: m.userId,
        percentage: Number(pctMap[m.userId] || 0),
      }));
      const totalPct = splits.reduce((s, x) => s + Math.round(x.percentage * 100), 0);
      if (totalPct !== 10000) {
        setError('Split percentages must total 100%');
        return;
      }
    } else if (splitType === 'fixed') {
      splits = members.map((m) => ({
        userId: m.userId,
        amountPaise: fixedMap[m.userId] ? rupeesToPaise(fixedMap[m.userId]) || 0 : 0,
      }));
      const sumFixed = splits.reduce((s, x) => s + x.amountPaise, 0);
      if (sumFixed !== totalAmountPaise) {
        setError('Fixed split amounts must equal the total expense amount');
        return;
      }
    }

    const payload = {
      title: title.trim(),
      categoryName,
      totalAmountPaise,
      paymentMethod,
      expenseDate: dateInputToUtcIso(expenseDate),
      paidBy: useMultiContrib ? undefined : paidBy,
      contributions,
      splitType,
      splits,
      isRefund,
    };

    setSaving(true);
    try {
      if (isEditing) {
        await editSharedExpense(tripId, initialExpense.id, payload);
      } else {
        await addSharedExpense(tripId, payload);
      }
      onClose();
    } catch (err) {
      setError(err?.message || 'Unable to save shared expense');
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      title={isEditing ? 'Edit Shared Expense' : 'Add Shared Expense'}
      onClose={onClose}
      maxWidth="sm:max-w-lg"
    >
      {error && (
        <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-500">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="se-title" className="mb-1 block text-xs font-medium text-sw-text">
              Title
            </label>
            <input
              id="se-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Resort Stay / Dinner"
              className="sw-input py-2"
            />
          </div>

          <div>
            <label htmlFor="se-amount" className="mb-1 block text-xs font-medium text-sw-text">
              Total Amount (₹)
            </label>
            <input
              id="se-amount"
              type="text"
              inputMode="decimal"
              value={amountRupees}
              onChange={(e) => setAmountRupees(e.target.value)}
              placeholder="2000"
              className="sw-input py-2"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="se-cat" className="mb-1 block text-xs font-medium text-sw-text">
              Category
            </label>
            <input
              id="se-cat"
              type="text"
              value={categoryName}
              onChange={(e) => setCategoryName(e.target.value)}
              className="sw-input py-2"
            />
          </div>
          <div>
            <label htmlFor="se-method" className="mb-1 block text-xs font-medium text-sw-text">
              Method
            </label>
            <Select
              id="se-method"
              value={paymentMethod}
              onChange={setPaymentMethod}
              options={PAYMENT_METHODS}
            />
          </div>
          <div>
            <label htmlFor="se-date" className="mb-1 block text-xs font-medium text-sw-text">
              Date
            </label>
            <input
              id="se-date"
              type="date"
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
              className="sw-input py-2"
            />
          </div>
        </div>

        {/* Who Paid / Unequal Contributions */}
        <div className="space-y-2.5 rounded-xl border border-sw-border bg-sw-brandSoft p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-sw-text">
              {isRefund ? 'Refund received by' : 'Who paid?'}
            </span>
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-sw-muted">
              <input
                type="checkbox"
                checked={useMultiContrib}
                onChange={(e) => setUseMultiContrib(e.target.checked)}
                className="accent-sw-primary"
              />
              <span>Both contributed</span>
            </label>
          </div>

          {!useMultiContrib ? (
            <Select
              ariaLabel="Paid by"
              value={paidBy}
              onChange={setPaidBy}
              options={members.map((m) => ({
                value: m.userId,
                label: `${m.name} (${m.email})`,
              }))}
            />
          ) : (
            <div className="space-y-2">
              {members.map((m) => (
                <div key={m.userId} className="flex items-center justify-between gap-2">
                  <span className="text-xs text-sw-text">{m.name}</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="₹ 0"
                    value={contribMap[m.userId] || ''}
                    onChange={(e) =>
                      setContribMap((prev) => ({ ...prev, [m.userId]: e.target.value }))
                    }
                    className="sw-input w-28 py-1 text-right text-xs"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Split Mode */}
        <div className="space-y-3 rounded-xl border border-sw-border bg-sw-brandSoft p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-sw-text">Split Mode</span>
            <Tabs
              items={[
                { value: 'equal', label: 'Equal' },
                { value: 'percentage', label: '%' },
                { value: 'fixed', label: 'Fixed ₹' },
              ]}
              value={splitType}
              onChange={setSplitType}
            />
          </div>

          {splitType === 'equal' && (
            <p className="text-xs text-sw-muted">
              Split equally across {members.length} active member{members.length === 1 ? '' : 's'} (remainder
              paise allocated deterministically).
            </p>
          )}

          {splitType === 'percentage' && (
            <div className="space-y-2">
              {members.map((m) => (
                <div key={m.userId} className="flex items-center justify-between gap-2">
                  <span className="text-xs text-sw-text">{m.name}</span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="100"
                      value={pctMap[m.userId] || ''}
                      onChange={(e) =>
                        setPctMap((prev) => ({ ...prev, [m.userId]: e.target.value }))
                      }
                      className="sw-input w-24 py-1 text-right text-xs"
                    />
                    <span className="text-xs text-sw-muted">%</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {splitType === 'fixed' && (
            <div className="space-y-2">
              {members.map((m) => (
                <div key={m.userId} className="flex items-center justify-between gap-2">
                  <span className="text-xs text-sw-text">{m.name}</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="₹ 0"
                    value={fixedMap[m.userId] || ''}
                    onChange={(e) =>
                      setFixedMap((prev) => ({ ...prev, [m.userId]: e.target.value }))
                    }
                    className="sw-input w-28 py-1 text-right text-xs"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-sw-text">
          <input
            type="checkbox"
            checked={isRefund}
            onChange={(e) => setIsRefund(e.target.checked)}
            className="accent-sw-primary"
          />
          <span>Mark as Refund / Reimbursement (reduces shared trip total)</span>
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={saving}>
            {isEditing ? 'Update Expense' : 'Save Expense'}
          </Button>
        </div>
      </form>
    </BottomSheet>
  );
}
