import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useCategoryStore } from '../../store/useCategoryStore';
import {
  CATEGORY_COLOR_SWATCHES,
  CATEGORY_ICON_KEYS,
  CATEGORY_ICON_MAP,
  CategoryIcon,
} from '../../utils/categoryIcons';
import { zodResolver } from '../../utils/zodResolver';
import { categoryFormSchema } from '../../validation/categorySchemas';
import { BottomSheet } from '../ui/BottomSheet';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';

export function CategoryFormModal({ isOpen, initialCategory = null, onClose }) {
  const { createCategory, updateCategory } = useCategoryStore();
  const [serverError, setServerError] = useState('');
  const isEditing = Boolean(initialCategory?.id);

  const {
    register,
    control,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      name: initialCategory?.name || '',
      type: initialCategory?.type || 'expense',
      icon: initialCategory?.icon || 'tag',
      color: initialCategory?.color || '#7C3AED',
    },
  });

  useEffect(() => {
    if (isOpen) {
      setServerError('');
      reset({
        name: initialCategory?.name || '',
        type: initialCategory?.type || 'expense',
        icon: initialCategory?.icon || 'tag',
        color: initialCategory?.color || '#7C3AED',
      });
    }
  }, [isOpen, initialCategory, reset]);

  const previewName = watch('name') || 'Category Preview';
  const previewIcon = watch('icon');
  const previewColor = watch('color');

  const onSubmit = async (values) => {
    setServerError('');
    try {
      if (isEditing) {
        await updateCategory(initialCategory.id, values);
      } else {
        await createCategory(values);
      }
      onClose();
    } catch (err) {
      setServerError(err?.message || 'Unable to save category');
    }
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      title={isEditing ? 'Edit Custom Category' : 'Create Custom Category'}
      onClose={onClose}
      maxWidth="sm:max-w-lg"
    >
      <div className="mb-4 flex items-center justify-between rounded-xl border border-sw-border bg-sw-brandSoft p-3">
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-sm"
            style={{ backgroundColor: previewColor }}
          >
            <CategoryIcon name={previewIcon} className="h-4 w-4" />
          </span>
          <span className="text-sm font-medium text-sw-text">{previewName}</span>
        </div>
        <span className="text-xs text-sw-muted">Live preview</span>
      </div>

      {serverError && (
        <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-500">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="cat-name" className="mb-1.5 block text-sm font-medium text-sw-text">
              Category name
            </label>
            <input
              id="cat-name"
              type="text"
              placeholder="e.g., Pet Care"
              className="sw-input"
              {...register('name')}
            />
            {errors.name && <p className="mt-1 text-xs text-rose-500">{errors.name.message}</p>}
          </div>

          <div>
            <label htmlFor="cat-type" className="mb-1.5 block text-sm font-medium text-sw-text">
              Type
            </label>
            <Controller
              control={control}
              name="type"
              render={({ field }) => (
                <Select
                  id="cat-type"
                  value={field.value}
                  onChange={field.onChange}
                  options={[
                    { value: 'expense', label: 'Expense' },
                    { value: 'income', label: 'Income' },
                    { value: 'both', label: 'Both' },
                  ]}
                />
              )}
            />
            {errors.type && <p className="mt-1 text-xs text-rose-500">{errors.type.message}</p>}
          </div>
        </div>

        <Controller
          control={control}
          name="icon"
          render={({ field }) => (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-sw-text">Icon</label>
              <div className="grid grid-cols-6 gap-2 sm:grid-cols-9">
                {CATEGORY_ICON_KEYS.map((key) => {
                  const { label } = CATEGORY_ICON_MAP[key];
                  const selected = field.value === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      title={label}
                      onClick={() => field.onChange(key)}
                      className={`flex h-10 items-center justify-center rounded-xl border transition ${
                        selected
                          ? 'border-sw-primary bg-sw-primary text-white shadow-sm'
                          : 'border-sw-border bg-sw-surface text-sw-muted hover:bg-sw-brandSoft hover:text-sw-text'
                      }`}
                    >
                      <CategoryIcon name={key} className="h-4 w-4" />
                    </button>
                  );
                })}
              </div>
              {errors.icon && <p className="mt-1 text-xs text-rose-500">{errors.icon.message}</p>}
            </div>
          )}
        />

        <Controller
          control={control}
          name="color"
          render={({ field }) => (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-sw-text">Color</label>
              <div className="flex flex-wrap items-center gap-2">
                {CATEGORY_COLOR_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => field.onChange(hex)}
                    aria-label={`Select color ${hex}`}
                    className={`h-7 w-7 rounded-full border-2 transition ${
                      field.value?.toUpperCase() === hex
                        ? 'scale-110 border-sw-text ring-2 ring-sw-primary/40'
                        : 'border-transparent'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
                <input
                  type="color"
                  value={field.value}
                  onChange={(e) => field.onChange(e.target.value)}
                  aria-label="Custom color picker"
                  className="h-8 w-10 cursor-pointer rounded-lg border border-sw-border bg-sw-surface p-0.5"
                />
              </div>
              {errors.color && <p className="mt-1 text-xs text-rose-500">{errors.color.message}</p>}
            </div>
          )}
        />

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {isEditing ? 'Save Changes' : 'Create Category'}
          </Button>
        </div>
      </form>
    </BottomSheet>
  );
}
