import { ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { PAYMENT_METHODS } from '../../constants/expenseConstants';
import { useAuthStore } from '../../store/useAuthStore';
import { useExpenseStore } from '../../store/useExpenseStore';
import { dateInputToUtcIso, toDateInputValue } from '../../utils/dateUtils';
import { paiseToRupeesInput, rupeesToPaise } from '../../utils/formatCurrency';
import { zodResolver } from '../../utils/zodResolver';
import { expenseFormSchema } from '../../validation/expenseSchemas';
import { Select } from '../ui/Select';
import { CategorySelect } from './CategorySelect';
import { PaymentMethodSelector } from './PaymentMethodSelector';

export function ExpenseForm({
  initialExpense = null,
  onSubmitSuccess,
  onCancel,
  quickMode = false,
}) {
  const userTimezone = useAuthStore((state) => state.user?.timezone || 'Asia/Kolkata');
  const { categories, fetchCategories, createExpense, updateExpense } = useExpenseStore();

  const [showAdvanced, setShowAdvanced] = useState(
    Boolean(!quickMode && (initialExpense?.notes || initialExpense?.tripId || initialExpense?.sharedTripId))
  );
  const [serverError, setServerError] = useState('');

  const isEditing = Boolean(initialExpense?.id);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(expenseFormSchema),
    defaultValues: {
      title: initialExpense?.title || '',
      amountRupees: initialExpense ? paiseToRupeesInput(initialExpense.amountPaise) : '',
      categoryId: initialExpense?.categoryId || categories[0]?.id || '',
      description: initialExpense?.description || '',
      expenseDate: toDateInputValue(initialExpense?.expenseDate, userTimezone),
      paymentMethod: initialExpense?.paymentMethod || 'upi',
      notes: initialExpense?.notes || '',
      tripId: initialExpense?.tripId || '',
      sharedTripId: initialExpense?.sharedTripId || '',
    },
  });

  const currentCategoryId = watch('categoryId');

  useEffect(() => {
    if (categories.length === 0) {
      fetchCategories();
    }
  }, [categories.length, fetchCategories]);

  useEffect(() => {
    if (!currentCategoryId && categories.length > 0 && !isEditing) {
      setValue('categoryId', categories[0].id);
    }
  }, [categories, currentCategoryId, isEditing, setValue]);

  const onSubmit = async (values) => {
    setServerError('');
    const amountPaise = rupeesToPaise(values.amountRupees);
    if (!amountPaise) {
      setServerError('Invalid rupee amount');
      return;
    }

    const payload = {
      title: values.title,
      amountPaise,
      categoryId: values.categoryId,
      description: values.description || '',
      expenseDate: dateInputToUtcIso(values.expenseDate),
      paymentMethod: values.paymentMethod,
      notes: values.notes || '',
      tripId: values.tripId ? values.tripId : null,
      sharedTripId: values.sharedTripId ? values.sharedTripId : null,
    };

    try {
      const saved = isEditing
        ? await updateExpense(initialExpense.id, payload)
        : await createExpense(payload);
      onSubmitSuccess?.(saved);
    } catch (err) {
      setServerError(err?.message || 'Unable to save expense');
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {serverError && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-500">
          {serverError}
        </div>
      )}

      {quickMode ? (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="expense-amount" className="mb-1 block text-xs font-medium text-sw-text">
                Amount (₹)
              </label>
              <input
                id="expense-amount"
                type="text"
                inputMode="decimal"
                placeholder="500"
                className="sw-input w-full text-sm"
                {...register('amountRupees')}
              />
              {errors.amountRupees && (
                <p className="mt-1 text-xs text-rose-500">{errors.amountRupees.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="expense-date" className="mb-1 block text-xs font-medium text-sw-text">
                Date
              </label>
              <input
                id="expense-date"
                type="date"
                className="sw-input min-w-0 w-full text-xs sm:text-sm"
                {...register('expenseDate')}
              />
              {errors.expenseDate && (
                <p className="mt-1 text-xs text-rose-500">{errors.expenseDate.message}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="expense-title" className="mb-1 block text-xs font-medium text-sw-text">
              Expense title
            </label>
            <input
              id="expense-title"
              type="text"
              placeholder="e.g., Lunch, Metro, Groceries"
              className="sw-input w-full text-sm"
              {...register('title')}
            />
            {errors.title && <p className="mt-1 text-xs text-rose-500">{errors.title.message}</p>}
          </div>

          <Controller
            control={control}
            name="categoryId"
            render={({ field }) => (
              <CategorySelect
                value={field.value}
                onChange={field.onChange}
                error={errors.categoryId?.message}
              />
            )}
          />

          <div>
            <label className="mb-1 block text-xs font-medium text-sw-text">Payment Method</label>
            <Controller
              control={control}
              name="paymentMethod"
              render={({ field }) => (
                <Select
                  ariaLabel="Payment method"
                  value={field.value}
                  onChange={field.onChange}
                  options={PAYMENT_METHODS}
                />
              )}
            />
            {errors.paymentMethod && (
              <p className="mt-1 text-xs text-rose-500">{errors.paymentMethod.message}</p>
            )}
          </div>
        </>
      ) : (
        <>
          {/* Prominent Amount Input */}
          <div
            className="rounded-2xl border border-sw-border bg-sw-brandSoft p-4"
            style={{ backgroundColor: 'var(--surface-secondary)' }}
          >
            <label htmlFor="expense-amount" className="block text-xs font-medium text-sw-muted">
              Amount (INR)
            </label>
            <div className="mt-1 flex items-center gap-2">
              <span className="text-2xl font-bold text-sw-primary">₹</span>
              <input
                id="expense-amount"
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                className="w-full bg-transparent text-3xl font-bold tracking-tight text-sw-text placeholder:text-sw-muted/50 focus:outline-none"
                {...register('amountRupees')}
              />
            </div>
            {errors.amountRupees && (
              <p className="mt-1 text-xs text-rose-500">{errors.amountRupees.message}</p>
            )}
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="expense-title" className="mb-1.5 block text-xs font-medium text-sw-muted">
                Expense title
              </label>
              <input
                id="expense-title"
                type="text"
                placeholder="e.g., Lunch, Metro, Groceries"
                className="sw-input w-full px-3.5 py-2.5 text-sm"
                {...register('title')}
              />
              {errors.title && <p className="mt-1 text-xs text-rose-500">{errors.title.message}</p>}
            </div>

            <div>
              <label htmlFor="expense-date" className="mb-1.5 block text-xs font-medium text-sw-muted">
                Date
              </label>
              <input
                id="expense-date"
                type="date"
                className="sw-input w-full px-3.5 py-2.5 text-sm"
                {...register('expenseDate')}
              />
              {errors.expenseDate && (
                <p className="mt-1 text-xs text-rose-500">{errors.expenseDate.message}</p>
              )}
            </div>
          </div>

          <Controller
            control={control}
            name="categoryId"
            render={({ field }) => (
              <CategorySelect
                value={field.value}
                onChange={field.onChange}
                error={errors.categoryId?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="paymentMethod"
            render={({ field }) => (
              <PaymentMethodSelector
                value={field.value}
                onChange={field.onChange}
                error={errors.paymentMethod?.message}
              />
            )}
          />

          <div>
            <label
              htmlFor="expense-description"
              className="mb-1.5 block text-xs font-medium text-sw-muted"
            >
              Description
            </label>
            <input
              id="expense-description"
              type="text"
              placeholder="Brief details about this spend"
              className="sw-input w-full px-3.5 py-2.5 text-sm"
              {...register('description')}
            />
            {errors.description && (
              <p className="mt-1 text-xs text-rose-500">{errors.description.message}</p>
            )}
          </div>
        </>
      )}

      <div>
        <button
          type="button"
          onClick={() => setShowAdvanced((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-sw-primary hover:underline"
        >
          {showAdvanced ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          <span>{showAdvanced ? 'Hide optional notes & trip links' : 'Add notes or trip association'}</span>
        </button>

        {showAdvanced && (
          <div className="mt-3 space-y-3 rounded-2xl border border-sw-border bg-sw-bg p-3.5">
            {quickMode && (
              <div>
                <label
                  htmlFor="quick-description"
                  className="mb-1 block text-xs font-medium text-sw-muted"
                >
                  Description
                </label>
                <input
                  id="quick-description"
                  type="text"
                  placeholder="Optional description"
                  className="sw-input w-full px-3 py-2 text-sm"
                  {...register('description')}
                />
              </div>
            )}

            <div>
              <label htmlFor="expense-notes" className="mb-1 block text-xs font-medium text-sw-muted">
                Optional notes
              </label>
              <textarea
                id="expense-notes"
                rows={2}
                placeholder="Receipt details or notes..."
                className="sw-input w-full px-3 py-2 text-sm"
                {...register('notes')}
              />
            </div>

            <div>
              <label
                htmlFor="expense-sharedTripId"
                className="mb-1 block text-xs font-medium text-sw-muted"
              >
                Shared Trip ID (optional)
              </label>
              <input
                id="expense-sharedTripId"
                type="text"
                placeholder="24-char Shared Trip ID"
                className="sw-input w-full px-3 py-2 text-xs"
                {...register('sharedTripId')}
              />
              {errors.sharedTripId && (
                <p className="mt-1 text-xs text-rose-500">{errors.sharedTripId.message}</p>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-end gap-2 pt-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="sw-btn-secondary px-4 py-2 text-xs"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={isSubmitting}
          className="sw-btn-primary inline-flex items-center justify-center gap-2 px-5 py-2 text-xs disabled:opacity-60"
        >
          {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          <span>{isSubmitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Save Expense'}</span>
        </button>
      </div>
    </form>
  );
}
