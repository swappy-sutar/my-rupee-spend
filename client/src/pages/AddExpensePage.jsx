import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { ExpenseForm } from '../components/expenses/ExpenseForm';
import { useToastStore } from '../store/useToastStore';

export function AddExpensePage() {
  const navigate = useNavigate();
  const addToast = useToastStore((state) => state.addToast);

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <Link
        to="/expenses"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-sw-muted hover:text-sw-text"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Expenses</span>
      </Link>

      <div className="sw-card p-5 sm:p-6">
        <h2 className="mb-4 text-lg font-bold text-sw-text">Add New Expense</h2>
        <ExpenseForm
          onCancel={() => navigate(-1)}
          onSubmitSuccess={() => {
            addToast({ type: 'success', message: 'Expense added successfully' });
            navigate('/expenses');
          }}
        />
      </div>
    </div>
  );
}
