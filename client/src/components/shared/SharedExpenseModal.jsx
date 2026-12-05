import { useEffect, useState } from 'react';
import { PAYMENT_METHODS } from '../../constants/expenseConstants';
import { useAuthStore } from '../../store/useAuthStore';
import { useSharedTripStore } from '../../store/useSharedTripStore';
import { dateInputToUtcIso, toDateInputValue } from '../../utils/dateUtils';
import { formatPaiseToINR, paiseToRupeesInput, rupeesToPaise } from '../../utils/formatCurrency';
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
    if (totalAmountPaise > 100_000_000_00) {
      setError('Amount cannot exceed ₹100 Cr');
      return;
    }

    let contributions;
    if (useMultiContrib) {
      for (const m of members) {
        const raw = String(contribMap[m.userId] ?? '').trim();
        if (raw && rupeesToPaise(raw) === null) {
          setError(`Enter a valid contribution amount for ${m.name}`);
          return;
        }
      }
      contributions = members.map((m) => ({
        userId: m.userId,
        amountPaise: String(contribMap[m.userId] ?? '').trim()
          ? rupeesToPaise(contribMap[m.userId]) || 0
          : 0,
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
      if (splits.some((x) => !Number.isFinite(x.percentage) || x.percentage < 0 || x.percentage > 100)) {
        setError('Each split percentage must be between 0% and 100%');
        return;
      }
      const totalPct = splits.reduce((s, x) => s + Math.round(x.percentage * 100), 0);
      if (totalPct !== 10000) {
        setError('Split percentages must total 100%');
        return;
      }
    } else if (splitType === 'fixed') {
      for (const m of members) {
        const raw = String(fixedMap[m.userId] ?? '').trim();
        if (raw && rupeesToPaise(raw) === null) {
          setError(`Enter a valid split amount for ${m.name}`);
          return;
        }
      }
      splits = members.map((m) => ({
        userId: m.userId,
        amountPaise: String(fixedMap[m.userId] ?? '').trim()
          ? rupeesToPaise(fixedMap[m.userId]) || 0
          : 0,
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

  const parsedTotalPaise = rupeesToPaise(amountRupees) || 0;
  const perMemberPaise =
    members.length > 0 && parsedTotalPaise > 0
      ? Math.round(parsedTotalPaise / members.length)
      : 0;

  return (
    <BottomSheet
      isOpen={isOpen}
      title={isEditing ? 'Edit Shared Expense' : 'Add Shared Expense'}
      subtitle={
        isEditing
          ? 'Update expense details or split breakdown'
          : 'Log a shared expense and split it fairly'
      }
      onClose={onClose}
      maxWidth="sm:max-w-lg"
    >
      {error && (
        <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-500">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label htmlFor="se-title" className="mb-1 block text-xs font-medium text-sw-muted">
            Title
          </label>
          <input
            id="se-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Resort Stay / Dinner"
            className="sw-input w-full py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="se-amount" className="mb-1 block text-xs font-medium text-sw-muted">
              Total Amount (₹)
            </label>
            <input
              id="se-amount"
              type="text"
              inputMode="decimal"
              value={amountRupees}
              onChange={(e) => setAmountRupees(e.target.value)}
              placeholder="2000"
              className="sw-input w-full py-2 text-sm font-semibold"
            />
          </div>
          <div>
            <label htmlFor="se-date" className="mb-1 block text-xs font-medium text-sw-muted">
              Date
            </label>
            <input
              id="se-date"
              type="date"
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
              className="sw-input w-full py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="se-cat" className="mb-1 block text-xs font-medium text-sw-muted">
              Category
            </label>
            <input
              id="se-cat"
              type="text"
              value={categoryName}
              onChange={(e) => setCategoryName(e.target.value)}
              className="sw-input w-full py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="se-method" className="mb-1 block text-xs font-medium text-sw-muted">
              Method
            </label>
            <Select
              id="se-method"
              value={paymentMethod}
              onChange={setPaymentMethod}
              options={PAYMENT_METHODS}
            />
          </div>
        </div>

        {/* Who Paid / Unequal Contributions */}
        <div className="space-y-2.5 rounded-2xl border border-sw-border bg-sw-bg/50 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-sw-text">
              {isRefund ? 'Refund received by' : 'Who paid?'}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={useMultiContrib}
              onClick={() => setUseMultiContrib((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                useMultiContrib
                  ? 'border-sw-primary bg-sw-accentSubtle text-sw-primary'
                  : 'border-sw-border bg-sw-surface text-sw-muted hover:text-sw-text'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full transition ${
                  useMultiContrib ? 'bg-sw-primary' : 'bg-sw-muted/50'
                }`}
              />
              <span>Both contributed</span>
            </button>
          </div>

          {!useMultiContrib ? (
            <Select
              ariaLabel="Paid by"
              value={paidBy}
              onChange={setPaidBy}
              options={members.map((m) => ({
                value: m.userId,
                label: m.name,
              }))}
            />
          ) : (
            <div className="space-y-2">
              {members.map((m) => (
                <div key={m.userId} className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs text-sw-text">{m.name}</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="₹ 0"
                    value={contribMap[m.userId] || ''}
                    onChange={(e) =>
                      setContribMap((prev) => ({ ...prev, [m.userId]: e.target.value }))
                    }
                    className="sw-input w-28 py-1.5 text-right text-xs"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Split Mode */}
        <div className="space-y-2.5 rounded-2xl border border-sw-border bg-sw-bg/50 p-3.5">
          <div className="flex items-center justify-between gap-2">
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
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-sw-muted">
              <span>
                Split equally across {members.length} active member{members.length === 1 ? '' : 's'}
              </span>
              {perMemberPaise > 0 && (
                <span className="rounded-full bg-sw-accentSubtle px-2.5 py-0.5 text-[11px] font-semibold text-sw-primary">
                  {formatPaiseToINR(perMemberPaise)} / person
                </span>
              )}
            </div>
          )}

          {splitType === 'percentage' && (
            <div className="space-y-2">
              {members.map((m) => (
                <div key={m.userId} className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs text-sw-text">{m.name}</span>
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
                      className="sw-input w-24 py-1.5 text-right text-xs"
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
                  <span className="truncate text-xs text-sw-text">{m.name}</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="₹ 0"
                    value={fixedMap[m.userId] || ''}
                    onChange={(e) =>
                      setFixedMap((prev) => ({ ...prev, [m.userId]: e.target.value }))
                    }
                    className="sw-input w-28 py-1.5 text-right text-xs"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={isRefund}
          onClick={() => setIsRefund((prev) => !prev)}
          className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition ${
            isRefund
              ? 'border-sw-primary bg-sw-accentSubtle/60'
              : 'border-sw-border bg-sw-bg/50 hover:border-sw-primary/40'
          }`}
        >
          <div>
            <p className="text-xs font-semibold text-sw-text">Mark as Refund / Reimbursement</p>
            <p className="text-[11px] text-sw-muted">Reduces shared trip total</p>
          </div>
          <span
            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition ${
              isRefund ? 'bg-sw-primary' : 'bg-sw-border'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                isRefund ? 'translate-x-4' : 'translate-x-0.5'
              }`}
            />
          </span>
        </button>

        <div className="grid grid-cols-2 gap-2.5 border-t border-sw-border/70 pt-3 sm:flex sm:justify-end">
          <Button variant="secondary" onClick={onClose} className="w-full sm:w-auto">
            Cancel
          </Button>
          <Button type="submit" isLoading={saving} className="w-full sm:w-auto">
            {isEditing ? 'Update Expense' : 'Save Expense'}
          </Button>
        </div>
      </form>
    </BottomSheet>
  );
}
