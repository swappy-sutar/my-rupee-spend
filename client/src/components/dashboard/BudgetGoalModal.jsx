import { useEffect, useState } from 'react';
import { useDashboardStore } from '../../store/useDashboardStore';
import { paiseToRupeesInput, rupeesToPaise } from '../../utils/formatCurrency';
import { BottomSheet } from '../ui/BottomSheet';
import { Button } from '../ui/Button';

export function BudgetGoalModal({ isOpen, currentBudgetPaise = 0, onClose }) {
  const saveMonthlyBudget = useDashboardStore((state) => state.saveMonthlyBudget);
  const [limitRupees, setLimitRupees] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setError('');
      setLimitRupees(currentBudgetPaise > 0 ? paiseToRupeesInput(currentBudgetPaise) : '');
    }
  }, [isOpen, currentBudgetPaise]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const limitPaise = rupeesToPaise(limitRupees);
    if (!limitPaise) {
      setError('Enter a valid monthly budget amount (> 0)');
      return;
    }

    setSaving(true);
    try {
      await saveMonthlyBudget({ limitPaise });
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
      title="Set Monthly Budget"
      onClose={onClose}
      maxWidth="sm:max-w-sm"
    >
      {error && (
        <div className="mb-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="budget-limit" className="mb-1.5 block text-sm font-medium text-sw-text">
            Monthly Spending Limit (INR ₹)
          </label>
          <input
            id="budget-limit"
            type="text"
            inputMode="decimal"
            value={limitRupees}
            onChange={(e) => setLimitRupees(e.target.value)}
            placeholder="e.g., 35000"
            className="sw-input"
          />
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={saving}>
            Save Budget
          </Button>
        </div>
      </form>
    </BottomSheet>
  );
}
