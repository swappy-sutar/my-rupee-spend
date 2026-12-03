import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { TRIP_ACTIVITY_TYPES } from '../../constants/tripConstants';
import { useTripStore } from '../../store/useTripStore';
import { formatPaiseToINR } from '../../utils/formatCurrency';
import { zodResolver } from '../../utils/zodResolver';
import { activityFormSchema } from '../../validation/tripSchemas';
import { BottomSheet } from '../ui/BottomSheet';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';

function toLocalDateTimeInput(utcIso) {
  const date = utcIso ? new Date(utcIso) : new Date();
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function ActivityFormModal({
  isOpen,
  tripId,
  initialActivity = null,
  tripExpenses = [],
  onClose,
}) {
  const { addActivity, updateActivity } = useTripStore();
  const [serverError, setServerError] = useState('');
  const isEditing = Boolean(initialActivity?.id);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(activityFormSchema),
    defaultValues: {
      activityType: 'visited_place',
      name: '',
      location: '',
      activityAt: toLocalDateTimeInput(),
      notes: '',
      expenseId: '',
      photoUrl: '',
    },
  });

  useEffect(() => {
    if (!isOpen) return;
    setServerError('');
    if (initialActivity) {
      reset({
        activityType: initialActivity.activityType || 'visited_place',
        name: initialActivity.name || '',
        location: initialActivity.location || '',
        activityAt: toLocalDateTimeInput(initialActivity.activityAt),
        notes: initialActivity.notes || '',
        expenseId: initialActivity.expenseId || '',
        photoUrl: initialActivity.photoUrl || '',
      });
    } else {
      reset({
        activityType: 'visited_place',
        name: '',
        location: '',
        activityAt: toLocalDateTimeInput(),
        notes: '',
        expenseId: '',
        photoUrl: '',
      });
    }
  }, [isOpen, initialActivity, reset]);

  const onSubmit = async (values) => {
    setServerError('');
    const payload = {
      activityType: values.activityType,
      name: values.name,
      location: values.location || '',
      activityAt: new Date(values.activityAt).toISOString(),
      notes: values.notes || '',
      expenseId: values.expenseId ? values.expenseId : null,
      photoUrl: values.photoUrl ? values.photoUrl : null,
    };

    try {
      if (isEditing) {
        await updateActivity(tripId, initialActivity.id, payload);
      } else {
        await addActivity(tripId, payload);
      }
      onClose();
    } catch (err) {
      setServerError(err?.message || 'Unable to save activity');
    }
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      title={isEditing ? 'Edit Trip Activity' : 'Record Trip Activity'}
      onClose={onClose}
      maxWidth="sm:max-w-lg"
    >
      {serverError && (
        <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-500">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5" noValidate>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="act-type" className="mb-1 block text-sm font-medium text-sw-text">
              Activity type
            </label>
            <Controller
              control={control}
              name="activityType"
              render={({ field }) => (
                <Select
                  id="act-type"
                  value={field.value}
                  onChange={field.onChange}
                  options={TRIP_ACTIVITY_TYPES}
                />
              )}
            />
          </div>

          <div>
            <label htmlFor="act-time" className="mb-1 block text-sm font-medium text-sw-text">
              Date &amp; time
            </label>
            <input
              id="act-time"
              type="datetime-local"
              className="sw-input py-2"
              {...register('activityAt')}
            />
            {errors.activityAt && (
              <p className="mt-1 text-xs text-rose-500">{errors.activityAt.message}</p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="act-name" className="mb-1 block text-sm font-medium text-sw-text">
            Activity name
          </label>
          <input
            id="act-name"
            type="text"
            placeholder="e.g., Abbey Falls Visit / Breakfast at Coorg Gate"
            className="sw-input py-2"
            {...register('name')}
          />
          {errors.name && <p className="mt-1 text-xs text-rose-500">{errors.name.message}</p>}
        </div>

        <div>
          <label htmlFor="act-loc" className="mb-1 block text-sm font-medium text-sw-text">
            Location
          </label>
          <input
            id="act-loc"
            type="text"
            placeholder="e.g., Madikeri, Karnataka"
            className="sw-input py-2"
            {...register('location')}
          />
        </div>

        <div>
          <label htmlFor="act-exp" className="mb-1 block text-sm font-medium text-sw-text">
            Link trip expense (optional)
          </label>
          <Controller
            control={control}
            name="expenseId"
            render={({ field }) => (
              <Select
                id="act-exp"
                value={field.value}
                onChange={field.onChange}
                options={[
                  { value: '', label: 'No linked expense' },
                  ...tripExpenses.map((e) => ({
                    value: e.id,
                    label: `${e.title} (${formatPaiseToINR(e.amountPaise)})`,
                  })),
                ]}
              />
            )}
          />
        </div>

        <div>
          <label htmlFor="act-notes" className="mb-1 block text-sm font-medium text-sw-text">
            Notes
          </label>
          <textarea
            id="act-notes"
            rows={2}
            placeholder="Timings, highlights, parking tips..."
            className="sw-input py-2"
            {...register('notes')}
          />
        </div>

        <div>
          <label htmlFor="act-photo" className="mb-1 block text-sm font-medium text-sw-text">
            Photo URL (optional)
          </label>
          <input
            id="act-photo"
            type="url"
            placeholder="https://example.com/activity.jpg"
            className="sw-input py-2"
            {...register('photoUrl')}
          />
          {errors.photoUrl && (
            <p className="mt-1 text-xs text-rose-500">{errors.photoUrl.message}</p>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {isEditing ? 'Save Activity' : 'Add Activity'}
          </Button>
        </div>
      </form>
    </BottomSheet>
  );
}
