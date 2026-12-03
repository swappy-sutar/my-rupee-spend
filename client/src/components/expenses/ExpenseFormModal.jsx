import { BottomSheet } from '../ui/BottomSheet';
import { ExpenseForm } from './ExpenseForm';

export function ExpenseFormModal({
  isOpen,
  title,
  initialExpense = null,
  quickMode = false,
  onClose,
  onSuccess,
}) {
  return (
    <BottomSheet isOpen={isOpen} title={title} onClose={onClose}>
      <ExpenseForm
        initialExpense={initialExpense}
        quickMode={quickMode}
        onCancel={onClose}
        onSubmitSuccess={(saved) => {
          onSuccess?.(saved);
          onClose();
        }}
      />
    </BottomSheet>
  );
}
