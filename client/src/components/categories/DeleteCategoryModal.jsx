import { AlertTriangle } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useCategoryStore } from '../../store/useCategoryStore';
import { BottomSheet } from '../ui/BottomSheet';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';

export function DeleteCategoryModal({ category, allCategories, onClose }) {
  const deleteCategory = useCategoryStore((state) => state.deleteCategory);
  const [reassignToCategoryId, setReassignToCategoryId] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState('');

  const compatibleCategories = useMemo(() => {
    if (!category) return [];
    return allCategories.filter(
      (c) =>
        c.id !== category.id &&
        (category.type === 'both' || c.type === 'both' || c.type === category.type)
    );
  }, [category, allCategories]);

  useEffect(() => {
    setIsDeleting(false);
    setError('');
    setReassignToCategoryId(compatibleCategories[0]?.id || '');
  }, [category, compatibleCategories]);

  const needsReassignment = (category?.expenseCount || 0) > 0;

  const handleConfirm = async () => {
    if (!category) return;
    if (needsReassignment && !reassignToCategoryId) {
      setError('Select a replacement category before deleting.');
      return;
    }

    setIsDeleting(true);
    setError('');
    try {
      await deleteCategory(category.id, needsReassignment ? reassignToCategoryId : null);
      onClose();
    } catch (err) {
      setError(err?.message || 'Unable to delete category');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <BottomSheet
      isOpen={Boolean(category)}
      title="Delete Category"
      onClose={onClose}
      maxWidth="sm:max-w-md"
    >
      {category && (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 text-sm text-sw-muted">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" />
            <p>
              Are you sure you want to delete{' '}
              <span className="font-semibold text-sw-text">{category.name}</span>?
            </p>
          </div>

          {needsReassignment && (
            <div className="space-y-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5">
              <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
                This category is currently used by {category.expenseCount} expense
                {category.expenseCount === 1 ? '' : 's'}. Reassign them safely before deleting:
              </p>
              <Select
                ariaLabel="Replacement category"
                value={reassignToCategoryId}
                onChange={setReassignToCategoryId}
                options={compatibleCategories.map((opt) => ({
                  value: opt.id,
                  label: `${opt.name}${opt.isDefault ? ' (Default)' : ''}`,
                  color: opt.color,
                }))}
              />
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="danger"
              isLoading={isDeleting}
              disabled={needsReassignment && !reassignToCategoryId}
              onClick={handleConfirm}
            >
              {needsReassignment ? 'Reassign & Delete' : 'Delete Category'}
            </Button>
          </div>
        </div>
      )}
    </BottomSheet>
  );
}
