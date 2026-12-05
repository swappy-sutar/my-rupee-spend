import { Check, ChevronDown, Plus, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useExpenseStore } from '../../store/useExpenseStore';
import { CategoryIcon } from '../../utils/categoryIcons';

export function CategorySelect({ value, onChange, error }) {
  const { categories, addCategory } = useExpenseStore();
  const [showQuickCreate, setShowQuickCreate] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState('#7C3AED');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const dropdownRef = useRef(null);

  const selectedCategory = categories.find((c) => c.id === value);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleQuickCreate = async () => {
    const trimmed = newName.trim();
    if (!trimmed) {
      setCreateError('Enter a category name');
      return;
    }
    setCreating(true);
    setCreateError('');
    try {
      const created = await addCategory({ name: trimmed, color: newColor });
      onChange(created.id);
      setNewName('');
      setShowQuickCreate(false);
    } catch (err) {
      setCreateError(err?.message || 'Failed to add category');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <label htmlFor="expense-category" className="text-sm font-medium text-sw-text">
          Category
        </label>
        <button
          type="button"
          onClick={() => {
            setShowQuickCreate((prev) => !prev);
            setIsOpen(false);
            setNewName('');
            setCreateError('');
          }}
          className="inline-flex items-center gap-1 text-xs font-medium text-sw-primary hover:underline"
        >
          {showQuickCreate ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          <span>{showQuickCreate ? 'Cancel' : 'New category'}</span>
        </button>
      </div>

      {showQuickCreate ? (
        <div className="space-y-2 rounded-xl border border-sw-border bg-sw-brandSoft p-3">
          <div className="flex gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g., Coffee & Snacks"
              maxLength={40}
              className="sw-input flex-1 py-1.5"
            />
            <input
              type="color"
              value={newColor}
              onChange={(e) => setNewColor(e.target.value)}
              aria-label="Category color"
              className="h-9 w-10 cursor-pointer rounded-lg border border-sw-border bg-sw-surface p-0.5"
            />
            <button
              type="button"
              disabled={creating}
              onClick={handleQuickCreate}
              className="sw-btn-primary px-3 py-1.5 text-xs"
            >
              {creating ? 'Adding...' : 'Add'}
            </button>
          </div>
          {createError && <p className="text-xs text-rose-500">{createError}</p>}
        </div>
      ) : (
        <div ref={dropdownRef} className="relative">
          <button
            id="expense-category"
            type="button"
            aria-haspopup="listbox"
            aria-expanded={isOpen}
            onClick={() => setIsOpen((prev) => !prev)}
            className="sw-input flex items-center justify-between gap-2 text-left"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              {selectedCategory ? (
                <>
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-white shadow-sm"
                    style={{ backgroundColor: selectedCategory.color || '#7C3AED' }}
                  >
                    <CategoryIcon name={selectedCategory.icon} className="h-3.5 w-3.5" />
                  </span>
                  <span className="truncate font-medium text-sw-text">{selectedCategory.name}</span>
                </>
              ) : (
                <span className="text-sw-muted">Select category</span>
              )}
            </span>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-sw-muted transition-transform duration-150 ${
                isOpen ? 'rotate-180 text-sw-primary' : ''
              }`}
            />
          </button>

          {isOpen && (
            <ul
              role="listbox"
              aria-label="Category options"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
              className="absolute left-0 right-0 z-50 mt-1.5 max-h-60 overflow-y-auto rounded-2xl border p-1.5 shadow-2xl"
            >
              {categories.map((cat) => {
                const isSelected = cat.id === value;
                return (
                  <li key={cat.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        onChange(cat.id);
                        setIsOpen(false);
                      }}
                      style={
                        isSelected
                          ? { backgroundColor: 'var(--accent-subtle)', color: 'var(--primary)' }
                          : undefined
                      }
                      className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition ${
                        isSelected
                          ? 'font-semibold'
                          : 'text-sw-text hover:bg-sw-brandSoft'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-white"
                          style={{ backgroundColor: cat.color || '#7C3AED' }}
                        >
                          <CategoryIcon name={cat.icon} className="h-3.5 w-3.5" />
                        </span>
                        <span className="truncate">{cat.name}</span>
                      </span>
                      {isSelected && <Check className="h-4 w-4 shrink-0 text-sw-primary" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {error && <p className="mt-1 text-xs text-rose-500">{error}</p>}
    </div>
  );
}
