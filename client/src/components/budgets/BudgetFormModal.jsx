import { useEffect, useState } from 'react';
import { useBudgetStore } from '../../store/useBudgetStore';
import { useExpenseStore } from '../../store/useExpenseStore';
import { paiseToRupeesInput, rupeesToPaise } from '../../utils/formatCurrency';
import { BottomSheet } from '../ui/BottomSheet';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';

export function BudgetFormModal({ isOpen, initialBudget = null, onClose }) {
  const { categories, fetchCategories } = useExpenseStore();
  const { createBudget, updateBudget } = useBudgetStore();
  const isEditing = Boolean(initialBudget?.id);

  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [period, setPeriod] = useState('monthly');
  const [limitRupees, setLimitRupees] = useState('');
  const [alertThreshold, setAlertThreshold] = useState('80');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    fetchCategories();
    if (initialBudget) {
      setName(initialBudget.name || '');
      setCategoryId(initialBudget.categoryId || '');
      setPeriod(initialBudget.period || 'monthly');
      setLimitRupees(paiseToRupeesInput(initialBudget.limitPaise));
      setAlertThreshold(String(initialBudget.alertThresholdPercent ?? 80));
    } else {
      setName('');
      setCategoryId('');
      setPeriod('monthly');
      setLimitRupees('');
      setAlertThreshold('80');
    }
  }, [isOpen, initialBudget, fetchCategories]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const limitPaise = rupeesToPaise(limitRupees);
    if (!limitPaise) {
      setError('Enter a valid rupee limit (> 0)');
      return;
    }
    if (limitPaise > 100_000_000_00) {
      setError('Budget limit cannot exceed ₹100 Cr');
      return;
    }

    const thresholdNum = Number.parseInt(alertThreshold, 10);
    if (Number.isNaN(thresholdNum) || thresholdNum < 1 || thresholdNum > 100) {
      setError('Alert threshold must be between 1% and 100%');
      return;
    }

    setSaving(true);
    try {
      if (isEditing) {
        await updateBudget(initialBudget.id, {
          name: name.trim() || undefined,
          period,
          limitPaise,
          alertThresholdPercent: thresholdNum,
        });
      } else {
        await createBudget({
          name: name.trim() || undefined,
          categoryId: categoryId || null,
          period,
          limitPaise,
          alertThresholdPercent: thresholdNum,
        });
      }
      onClose();
    } catch (err) {
      setError(err?.message || 'Unable to save budget');
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      title={isEditing ? 'Edit Budget' : 'Create Budget'}
      onClose={onClose}
      maxWidth="sm:max-w-md"
    >
      {error && (
        <div className="mb-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {!isEditing && (
          <div>
            <label htmlFor="bg-cat" className="mb-1 block text-xs font-medium text-sw-text">
              Scope (Overall or Category)
            </label>
            <Select
              id="bg-cat"
              value={categoryId}
              onChange={setCategoryId}
              options={[
                { value: '', label: 'Overall Spending Budget' },
                ...categories.map((c) => ({ value: c.id, label: c.name, color: c.color })),
              ]}
            />
          </div>
        )}

        <div>
          <label htmlFor="bg-name" className="mb-1 block text-xs font-medium text-sw-text">
            Budget Name (optional)
          </label>
          <input
            id="bg-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Monthly Food Limit"
            className="sw-input py-2"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="bg-period" className="mb-1 block text-xs font-medium text-sw-text">
              Period
            </label>
            <Select
              id="bg-period"
              value={period}
              onChange={setPeriod}
              options={[
                { value: 'monthly', label: 'Monthly' },
                { value: 'weekly', label: 'Weekly' },
                { value: 'yearly', label: 'Yearly' },
              ]}
            />
          </div>

          <div>
            <label htmlFor="bg-limit" className="mb-1 block text-xs font-medium text-sw-text">
              Limit (₹)
            </label>
            <input
              id="bg-limit"
              type="text"
              inputMode="decimal"
              value={limitRupees}
              onChange={(e) => setLimitRupees(e.target.value)}
              placeholder="10000"
              className="sw-input py-2"
            />
          </div>

          <div>
            <label htmlFor="bg-alert" className="mb-1 block text-xs font-medium text-sw-text">
              Alert at (%)
            </label>
            <input
              id="bg-alert"
              type="number"
              min="1"
              max="100"
              value={alertThreshold}
              onChange={(e) => setAlertThreshold(e.target.value)}
              className="sw-input py-2"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={saving}>
            {isEditing ? 'Save Budget' : 'Create Budget'}
          </Button>
        </div>
      </form>
    </BottomSheet>
  );
}
