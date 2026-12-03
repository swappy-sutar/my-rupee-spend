import { useEffect, useState } from 'react';
import { PAYMENT_METHODS } from '../../constants/expenseConstants';
import { listExpenses } from '../../services/expenseService';
import { useAuthStore } from '../../store/useAuthStore';
import { useExpenseStore } from '../../store/useExpenseStore';
import { useTripStore } from '../../store/useTripStore';
import { dateInputToUtcIso, toDateInputValue } from '../../utils/dateUtils';
import { formatPaiseToINR, rupeesToPaise } from '../../utils/formatCurrency';
import { BottomSheet } from '../ui/BottomSheet';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { Tabs } from '../ui/Tabs';

export function TripExpenseModal({ isOpen, tripId, onClose }) {
  const userTimezone = useAuthStore((state) => state.user?.timezone || 'Asia/Kolkata');
  const { categories, fetchCategories } = useExpenseStore();
  const { createTripExpense, linkExpense } = useTripStore();

  const [mode, setMode] = useState('create'); // 'create' | 'link'
  const [title, setTitle] = useState('');
  const [amountRupees, setAmountRupees] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [expenseDate, setExpenseDate] = useState(toDateInputValue(null, userTimezone));
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [existingExpenses, setExistingExpenses] = useState([]);
  const [selectedExpenseId, setSelectedExpenseId] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    fetchCategories().then((cats) => {
      if (cats.length > 0 && !categoryId) {
        setCategoryId(cats[0].id);
      }
    });
    listExpenses({ limit: 50 }).then((res) => {
      const unlinked = (res.data || []).filter((e) => !e.tripId && !e.sharedTripId);
      setExistingExpenses(unlinked);
      if (unlinked.length > 0) setSelectedExpenseId(unlinked[0].id);
    });
  }, [isOpen, fetchCategories, categoryId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (mode === 'create') {
        const amountPaise = rupeesToPaise(amountRupees);
        if (!title.trim() || !amountPaise || !categoryId) {
          setError('Title, valid rupee amount, and category are required');
          setSaving(false);
          return;
        }
        await createTripExpense(tripId, {
          title: title.trim(),
          amountPaise,
          categoryId,
          expenseDate: dateInputToUtcIso(expenseDate),
          paymentMethod,
        });
        setTitle('');
        setAmountRupees('');
      } else {
        if (!selectedExpenseId) {
          setError('Select an expense to link');
          setSaving(false);
          return;
        }
        await linkExpense(tripId, selectedExpenseId);
      }
      onClose();
    } catch (err) {
      setError(err?.message || 'Unable to add trip expense');
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet isOpen={isOpen} title="Trip Expense" onClose={onClose} maxWidth="sm:max-w-md">
      <Tabs
        items={[
          { value: 'create', label: 'Create New' },
          { value: 'link', label: 'Link Existing' },
        ]}
        value={mode}
        onChange={setMode}
        className="mb-4 grid w-full grid-cols-2"
      />

      {error && (
        <div className="mb-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {mode === 'create' ? (
          <>
            <div>
              <label htmlFor="te-title" className="mb-1 block text-sm font-medium text-sw-text">
                Title
              </label>
              <input
                id="te-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Highway Toll / Petrol / Hotel"
                className="sw-input py-2"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="te-amount" className="mb-1 block text-sm font-medium text-sw-text">
                  Amount (₹)
                </label>
                <input
                  id="te-amount"
                  type="text"
                  inputMode="decimal"
                  value={amountRupees}
                  onChange={(e) => setAmountRupees(e.target.value)}
                  placeholder="500"
                  className="sw-input py-2"
                />
              </div>
              <div>
                <label htmlFor="te-date" className="mb-1 block text-sm font-medium text-sw-text">
                  Date
                </label>
                <input
                  id="te-date"
                  type="date"
                  value={expenseDate}
                  onChange={(e) => setExpenseDate(e.target.value)}
                  className="sw-input py-2"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="te-cat" className="mb-1 block text-sm font-medium text-sw-text">
                  Category
                </label>
                <Select
                  id="te-cat"
                  value={categoryId}
                  onChange={setCategoryId}
                  options={categories.map((c) => ({
                    value: c.id,
                    label: c.name,
                    color: c.color,
                  }))}
                />
              </div>
              <div>
                <label htmlFor="te-method" className="mb-1 block text-sm font-medium text-sw-text">
                  Payment
                </label>
                <Select
                  id="te-method"
                  value={paymentMethod}
                  onChange={setPaymentMethod}
                  options={PAYMENT_METHODS}
                />
              </div>
            </div>
          </>
        ) : (
          <div>
            <label htmlFor="te-existing" className="mb-1 block text-sm font-medium text-sw-text">
              Select unlinked expense
            </label>
            {existingExpenses.length === 0 ? (
              <p className="rounded-xl border border-sw-border bg-sw-brandSoft p-3 text-xs text-sw-muted">
                No unlinked personal expenses available. Switch to &ldquo;Create New&rdquo; to log
                one directly inside this trip.
              </p>
            ) : (
              <Select
                id="te-existing"
                value={selectedExpenseId}
                onChange={setSelectedExpenseId}
                options={existingExpenses.map((e) => ({
                  value: e.id,
                  label: `${e.title} — ${formatPaiseToINR(e.amountPaise)}`,
                }))}
              />
            )}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            isLoading={saving}
            disabled={mode === 'link' && existingExpenses.length === 0}
          >
            {mode === 'create' ? 'Save Expense' : 'Link Expense'}
          </Button>
        </div>
      </form>
    </BottomSheet>
  );
}
