import { useEffect, useState } from 'react';
import { PAYMENT_METHODS } from '../../constants/expenseConstants';
import { listCategories } from '../../services/categoryService';
import { useAuthStore } from '../../store/useAuthStore';
import { useDashboardStore } from '../../store/useDashboardStore';
import { dateInputToUtcIso, toDateInputValue } from '../../utils/dateUtils';
import { rupeesToPaise } from '../../utils/formatCurrency';
import { BottomSheet } from '../ui/BottomSheet';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';

export function QuickIncomeModal({ isOpen, onClose }) {
  const userTimezone = useAuthStore((state) => state.user?.timezone || 'Asia/Kolkata');
  const addIncome = useDashboardStore((state) => state.addIncome);

  const [incomeCategories, setIncomeCategories] = useState([]);
  const [title, setTitle] = useState('');
  const [amountRupees, setAmountRupees] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [incomeDate, setIncomeDate] = useState(toDateInputValue(null, userTimezone));
  const [paymentMethod, setPaymentMethod] = useState('bank_transfer');
  const [catError, setCatError] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadIncomeCategories = () => {
    setCatError('');
    listCategories({ type: 'income' })
      .then((res) => {
        const list = res.data || [];
        setIncomeCategories(list);
        if (list.length > 0) {
          setCategoryId((prev) => prev || list[0].id);
        }
      })
      .catch((err) => {
        setCatError(err?.message || 'Unable to load income categories');
      });
  };

  useEffect(() => {
    if (!isOpen) {
      setTitle('');
      setAmountRupees('');
      setError('');
      setCatError('');
      return;
    }
    setError('');
    setIncomeDate(toDateInputValue(null, userTimezone));
    loadIncomeCategories();
  }, [isOpen, userTimezone]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const amountPaise = rupeesToPaise(amountRupees);
    if (!title.trim()) {
      setError('Enter an income title');
      return;
    }
    if (!amountPaise) {
      setError('Enter a valid rupee amount (> 0)');
      return;
    }
    if (!categoryId) {
      setError('Select an income category');
      return;
    }

    setSaving(true);
    try {
      await addIncome({
        title: title.trim(),
        amountPaise,
        categoryId,
        incomeDate: dateInputToUtcIso(incomeDate),
        paymentMethod,
      });
      setTitle('');
      setAmountRupees('');
      onClose();
    } catch (err) {
      setError(err?.message || 'Unable to record income');
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet isOpen={isOpen} title="Record Income" onClose={onClose} maxWidth="sm:max-w-md">
      {error && (
        <div className="mb-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">
          {error}
        </div>
      )}

      {catError && (
        <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-600 dark:text-amber-400">
          <span>{catError}</span>
          <button
            type="button"
            onClick={loadIncomeCategories}
            className="shrink-0 font-semibold underline hover:opacity-80"
          >
            Retry
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label htmlFor="inc-title" className="mb-1 block text-sm font-medium text-sw-text">
            Title
          </label>
          <input
            id="inc-title"
            type="text"
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Monthly Salary"
            className="sw-input py-2"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="inc-amount" className="mb-1 block text-sm font-medium text-sw-text">
              Amount (₹)
            </label>
            <input
              id="inc-amount"
              type="text"
              inputMode="decimal"
              value={amountRupees}
              onChange={(e) => setAmountRupees(e.target.value)}
              placeholder="50000"
              className="sw-input py-2"
            />
          </div>

          <div>
            <label htmlFor="inc-date" className="mb-1 block text-sm font-medium text-sw-text">
              Date
            </label>
            <input
              id="inc-date"
              type="date"
              value={incomeDate}
              onChange={(e) => setIncomeDate(e.target.value)}
              className="sw-input py-2"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="inc-cat" className="mb-1 block text-sm font-medium text-sw-text">
              Category
            </label>
            <Select
              id="inc-cat"
              value={categoryId}
              onChange={setCategoryId}
              options={incomeCategories.map((c) => ({ value: c.id, label: c.name, color: c.color }))}
            />
          </div>

          <div>
            <label htmlFor="inc-method" className="mb-1 block text-sm font-medium text-sw-text">
              Method
            </label>
            <Select
              id="inc-method"
              value={paymentMethod}
              onChange={setPaymentMethod}
              options={PAYMENT_METHODS}
            />
          </div>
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
            Save Income
          </Button>
        </div>
      </form>
    </BottomSheet>
  );
}
