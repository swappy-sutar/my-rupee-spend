import { Calendar, CreditCard, FileText, Pencil, Tag, Trash2, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { PAYMENT_METHOD_LABELS } from '../../constants/expenseConstants';
import { useAuthStore } from '../../store/useAuthStore';
import { formatUtcDateTime, formatUtcToTimezone } from '../../utils/dateUtils';
import { formatPaiseToINR } from '../../utils/formatCurrency';
import { Button } from '../ui/Button';
import { Drawer } from '../ui/Drawer';

export function ExpenseDetailDrawer({ expense, onClose, onEdit, onDelete }) {
  const userTimezone = useAuthStore((state) => state.user?.timezone || 'Asia/Kolkata');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    setConfirmDelete(false);
    setIsDeleting(false);
    setDeleteError('');
  }, [expense?.id]);

  if (!expense) return null;

  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    setDeleteError('');
    try {
      await onDelete(expense.id);
      onClose();
    } catch (err) {
      setDeleteError(err?.message || 'Failed to delete expense');
      setIsDeleting(false);
    }
  };

  const footer = confirmDelete ? (
    <div className="space-y-2.5">
      {deleteError && <p className="text-xs text-rose-500">{deleteError}</p>}
      <p className="text-xs font-medium text-rose-500">
        Delete &ldquo;{expense.title}&rdquo;? This cannot be undone from the UI.
      </p>
      <div className="flex gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setConfirmDelete(false)}
          className="flex-1"
        >
          Cancel
        </Button>
        <Button
          variant="danger"
          size="sm"
          isLoading={isDeleting}
          onClick={handleConfirmDelete}
          className="flex-1"
        >
          Confirm Delete
        </Button>
      </div>
    </div>
  ) : (
    <div className="flex gap-2.5">
      <Button variant="primary" onClick={() => onEdit(expense)} className="flex-1">
        <Pencil className="h-4 w-4" />
        <span>Edit</span>
      </Button>
      <Button
        variant="danger"
        onClick={() => setConfirmDelete(true)}
        className="px-4"
      >
        <Trash2 className="h-4 w-4" />
        <span>Delete</span>
      </Button>
    </div>
  );

  return (
    <Drawer
      isOpen={Boolean(expense)}
      title="Expense Details"
      onClose={onClose}
      footer={footer}
      keepNavigationVisible
    >
      <div className="space-y-5">
        <div className="rounded-2xl border border-sw-border bg-sw-brandSoft p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h4 className="text-lg font-semibold text-sw-text first-letter:uppercase">{expense.title}</h4>
              <p className="mt-1 text-xs text-sw-muted">
                Logged by {expense.creator?.name || 'You'}
              </p>
            </div>
            <span className="text-xl font-bold text-sw-primary">
              {formatPaiseToINR(expense.amountPaise)}
            </span>
          </div>
        </div>

        <dl className="space-y-3 text-sm">
          <div className="flex items-center justify-between border-b border-sw-border pb-2.5">
            <dt className="flex items-center gap-2 text-sw-muted">
              <Tag className="h-4 w-4" />
              <span>Category</span>
            </dt>
            <dd className="flex items-center gap-2 font-medium text-sw-text">
              {expense.category?.color && (
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: expense.category.color }}
                />
              )}
              <span>{expense.category?.name || 'Uncategorized'}</span>
            </dd>
          </div>

          <div className="flex items-center justify-between border-b border-sw-border pb-2.5">
            <dt className="flex items-center gap-2 text-sw-muted">
              <CreditCard className="h-4 w-4" />
              <span>Payment Method</span>
            </dt>
            <dd className="font-medium text-sw-text">
              {PAYMENT_METHOD_LABELS[expense.paymentMethod] || expense.paymentMethod}
            </dd>
          </div>

          <div className="flex items-center justify-between border-b border-sw-border pb-2.5">
            <dt className="flex items-center gap-2 text-sw-muted">
              <Calendar className="h-4 w-4" />
              <span>Expense Date</span>
            </dt>
            <dd className="font-medium text-sw-text">
              {formatUtcToTimezone(expense.expenseDate, userTimezone)}
            </dd>
          </div>

          {expense.sharedTripId && (
            <div className="flex items-center justify-between border-b border-sw-border pb-2.5">
              <dt className="flex items-center gap-2 text-sw-muted">
                <Users className="h-4 w-4" />
                <span>Shared Trip ID</span>
              </dt>
              <dd className="font-mono text-xs text-sw-text">{expense.sharedTripId}</dd>
            </div>
          )}
        </dl>

        {expense.description && (
          <div>
            <h5 className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-sw-muted">
              <FileText className="h-3.5 w-3.5" />
              <span>Description</span>
            </h5>
            <p className="rounded-xl border border-sw-border bg-sw-brandSoft p-3 text-sm text-sw-text">
              {expense.description}
            </p>
          </div>
        )}

        {expense.notes && (
          <div>
            <h5 className="mb-1 text-xs font-semibold uppercase tracking-wide text-sw-muted">
              Notes
            </h5>
            <p className="whitespace-pre-wrap rounded-xl border border-sw-border bg-sw-brandSoft p-3 text-sm text-sw-text">
              {expense.notes}
            </p>
          </div>
        )}

        <div className="text-xs text-sw-muted">
          <p>Created: {formatUtcDateTime(expense.createdAt, userTimezone)}</p>
          <p>Updated: {formatUtcDateTime(expense.updatedAt, userTimezone)}</p>
        </div>

        {deleteError && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">
            {deleteError}
          </div>
        )}
      </div>
    </Drawer>
  );
}
