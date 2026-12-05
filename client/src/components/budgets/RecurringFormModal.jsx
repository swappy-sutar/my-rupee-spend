import { useEffect, useState } from 'react';
import { PAYMENT_METHODS } from '../../constants/expenseConstants';
import { useAuthStore } from '../../store/useAuthStore';
import { useExpenseStore } from '../../store/useExpenseStore';
import { useRecurringStore } from '../../store/useRecurringStore';
import { dateInputToUtcIso, toDateInputValue } from '../../utils/dateUtils';
import { paiseToRupeesInput, rupeesToPaise } from '../../utils/formatCurrency';
import { BottomSheet } from '../ui/BottomSheet';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';

export function RecurringFormModal({ isOpen, initialItem = null, onClose }) {
  const userTimezone = useAuthStore((state) => state.user?.timezone || 'Asia/Kolkata');
  const { categories, fetchCategories } = useExpenseStore();
  const { createRecurring, updateRecurring } = useRecurringStore();
  const isEditing = Boolean(initialItem?.id);

  const [title, setTitle] = useState('');
  const [amountRupees, setAmountRupees] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [frequency, setFrequency] = useState('monthly');
  const [startDate, setStartDate] = useState(toDateInputValue(null, userTimezone));
  const [endDate, setEndDate] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    fetchCategories().then((cats) => {
      if (!initialItem && cats.length > 0) {
        setCategoryId((prev) => prev || cats[0].id);
      }
    });

    if (initialItem) {
      setTitle(initialItem.title || '');
      setAmountRupees(paiseToRupeesInput(initialItem.amountPaise));
      setCategoryId(initialItem.categoryId || '');
      setPaymentMethod(initialItem.paymentMethod || 'upi');
      setFrequency(initialItem.frequency || 'monthly');
      setStartDate(toDateInputValue(initialItem.startDate, userTimezone));
      setEndDate(initialItem.endDate ? toDateInputValue(initialItem.endDate, userTimezone) : '');
      setNotes(initialItem.notes || '');
    } else {
      setTitle('');
      setAmountRupees('');
      setPaymentMethod('upi');
      setFrequency('monthly');
      setStartDate(toDateInputValue(null, userTimezone));
      setEndDate('');
      setNotes('');
    }
  }, [isOpen, initialItem, userTimezone, fetchCategories]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const amountPaise = rupeesToPaise(amountRupees);
    if (!title.trim() || !amountPaise || !categoryId) {
      setError('Title, valid amount, and category are required');
      return;
    }
    if (amountPaise > 100_000_000_00) {
      setError('Amount cannot exceed ₹100 Cr');
      return;
    }
    if (endDate && startDate && endDate < startDate) {
      setError('End date cannot be before start date');
      return;
    }

    setSaving(true);
    try {
      if (isEditing) {
        await updateRecurring(initialItem.id, {
          title: title.trim(),
          amountPaise,
          categoryId,
          paymentMethod,
          frequency,
          endDate: endDate ? dateInputToUtcIso(endDate) : null,
          notes,
        });
      } else {
        await createRecurring({
          title: title.trim(),
          amountPaise,
          categoryId,
          paymentMethod,
          frequency,
          startDate: dateInputToUtcIso(startDate),
          endDate: endDate ? dateInputToUtcIso(endDate) : null,
          notes,
        });
      }
      onClose();
    } catch (err) {
      setError(err?.message || 'Unable to save recurring expense');
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      title={isEditing ? 'Edit Recurring Expense' : 'Create Recurring Expense'}
      onClose={onClose}
      maxWidth="sm:max-w-lg"
    >
      {error && (
        <div className="mb-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="rec-title" className="mb-1 block text-xs font-medium text-sw-text">
              Title
            </label>
            <input
              id="rec-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., House Rent / Fiber Internet"
              className="sw-input py-2"
            />
          </div>

          <div>
            <label htmlFor="rec-amount" className="mb-1 block text-xs font-medium text-sw-text">
              Amount (₹)
            </label>
            <input
              id="rec-amount"
              type="text"
              inputMode="decimal"
              value={amountRupees}
              onChange={(e) => setAmountRupees(e.target.value)}
              placeholder="15000"
              className="sw-input py-2"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="rec-cat" className="mb-1 block text-xs font-medium text-sw-text">
              Category
            </label>
            <Select
              id="rec-cat"
              value={categoryId}
              onChange={setCategoryId}
              options={categories.map((c) => ({ value: c.id, label: c.name, color: c.color }))}
            />
          </div>

          <div>
            <label htmlFor="rec-freq" className="mb-1 block text-xs font-medium text-sw-text">
              Frequency
            </label>
            <Select
              id="rec-freq"
              value={frequency}
              onChange={setFrequency}
              options={[
                { value: 'daily', label: 'Daily' },
                { value: 'weekly', label: 'Weekly' },
                { value: 'monthly', label: 'Monthly' },
                { value: 'yearly', label: 'Yearly' },
              ]}
            />
          </div>

          <div>
            <label htmlFor="rec-method" className="mb-1 block text-xs font-medium text-sw-text">
              Method
            </label>
            <Select
              id="rec-method"
              value={paymentMethod}
              onChange={setPaymentMethod}
              options={PAYMENT_METHODS}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="rec-start" className="mb-1 block text-xs font-medium text-sw-text">
              Start Date
            </label>
            <input
              id="rec-start"
              type="date"
              disabled={isEditing}
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="sw-input py-2 disabled:opacity-60"
            />
          </div>

          <div>
            <label htmlFor="rec-end" className="mb-1 block text-xs font-medium text-sw-text">
              End Date (optional)
            </label>
            <input
              id="rec-end"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="sw-input py-2"
            />
          </div>
        </div>

        <div>
          <label htmlFor="rec-notes" className="mb-1 block text-xs font-medium text-sw-text">
            Notes (optional)
          </label>
          <input
            id="rec-notes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Auto-debit / EMI reference"
            className="sw-input py-2"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={saving}>
            {isEditing ? 'Save Changes' : 'Create Recurring'}
          </Button>
        </div>
      </form>
    </BottomSheet>
  );
}
