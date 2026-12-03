import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  TRANSPORT_TYPES,
  TRIP_PURPOSES,
  TRIP_STATUSES,
} from '../../constants/tripConstants';
import { useAuthStore } from '../../store/useAuthStore';
import { useTripStore } from '../../store/useTripStore';
import { dateInputToUtcIso, toDateInputValue } from '../../utils/dateUtils';
import { zodResolver } from '../../utils/zodResolver';
import { tripFormSchema } from '../../validation/tripSchemas';
import { BottomSheet } from '../ui/BottomSheet';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';

export function TripFormModal({ isOpen, initialTrip = null, onClose }) {
  const userTimezone = useAuthStore((state) => state.user?.timezone || 'Asia/Kolkata');
  const { createTrip, updateTrip } = useTripStore();
  const [serverError, setServerError] = useState('');
  const isEditing = Boolean(initialTrip?.id);

  const {
    register,
    control,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(tripFormSchema),
    defaultValues: {
      title: '',
      startLocation: '',
      destination: '',
      startDate: toDateInputValue(null, userTimezone),
      endDate: toDateInputValue(null, userTimezone),
      purpose: 'leisure',
      transportType: 'car',
      status: 'planned',
      tripType: 'solo',
      startOdometer: '',
      endOdometer: '',
      totalDistanceKm: '',
      description: '',
      photosText: '',
    },
  });

  useEffect(() => {
    if (!isOpen) return;
    setServerError('');
    if (initialTrip) {
      reset({
        title: initialTrip.title || '',
        startLocation: initialTrip.startLocation || '',
        destination: initialTrip.destination || '',
        startDate: toDateInputValue(initialTrip.startDate, userTimezone),
        endDate: toDateInputValue(initialTrip.endDate, userTimezone),
        purpose: initialTrip.purpose || 'leisure',
        transportType: initialTrip.transportType || 'car',
        status: initialTrip.status || 'planned',
        tripType: initialTrip.tripType || 'solo',
        startOdometer:
          initialTrip.startOdometer !== null && initialTrip.startOdometer !== undefined
            ? String(initialTrip.startOdometer)
            : '',
        endOdometer:
          initialTrip.endOdometer !== null && initialTrip.endOdometer !== undefined
            ? String(initialTrip.endOdometer)
            : '',
        totalDistanceKm:
          initialTrip.totalDistanceKm !== null && initialTrip.totalDistanceKm !== undefined
            ? String(initialTrip.totalDistanceKm)
            : '',
        description: initialTrip.description || '',
        photosText: Array.isArray(initialTrip.photos) ? initialTrip.photos.join('\n') : '',
      });
    } else {
      reset({
        title: '',
        startLocation: '',
        destination: '',
        startDate: toDateInputValue(null, userTimezone),
        endDate: toDateInputValue(null, userTimezone),
        purpose: 'leisure',
        transportType: 'car',
        status: 'planned',
        tripType: 'solo',
        startOdometer: '',
        endOdometer: '',
        totalDistanceKm: '',
        description: '',
        photosText: '',
      });
    }
  }, [isOpen, initialTrip, userTimezone, reset]);

  const startOdo = watch('startOdometer');
  const endOdo = watch('endOdometer');
  const autoDist =
    startOdo && endOdo && Number(endOdo) >= Number(startOdo)
      ? (Number(endOdo) - Number(startOdo)).toFixed(1)
      : null;

  const onSubmit = async (values) => {
    setServerError('');
    const photos = values.photosText
      ? values.photosText
          .split(/\r?\n|,/)
          .map((u) => u.trim())
          .filter(Boolean)
      : [];

    const payload = {
      title: values.title,
      startLocation: values.startLocation,
      destination: values.destination,
      startDate: dateInputToUtcIso(values.startDate),
      endDate: dateInputToUtcIso(values.endDate),
      purpose: values.purpose,
      transportType: values.transportType,
      status: values.status,
      startOdometer: values.startOdometer ? Number(values.startOdometer) : null,
      endOdometer: values.endOdometer ? Number(values.endOdometer) : null,
      totalDistanceKm: values.totalDistanceKm ? Number(values.totalDistanceKm) : null,
      description: values.description || '',
      photos,
    };

    if (!isEditing) {
      payload.tripType = values.tripType;
    }

    try {
      if (isEditing) {
        await updateTrip(initialTrip.id, payload);
      } else {
        await createTrip(payload);
      }
      onClose();
    } catch (err) {
      setServerError(err?.message || 'Unable to save trip');
    }
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      title={isEditing ? 'Edit Trip' : 'Create New Trip'}
      onClose={onClose}
      maxWidth="sm:max-w-2xl"
    >
      {serverError && (
        <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-500">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div>
          <label htmlFor="trip-title" className="mb-1 block text-sm font-medium text-sw-text">
            Trip title
          </label>
          <input
            id="trip-title"
            type="text"
            placeholder="e.g., Bangalore to Coorg Road Trip"
            className="sw-input py-2"
            {...register('title')}
          />
          {errors.title && <p className="mt-1 text-xs text-rose-500">{errors.title.message}</p>}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="trip-start-loc" className="mb-1 block text-sm font-medium text-sw-text">
              Starting location
            </label>
            <input
              id="trip-start-loc"
              type="text"
              placeholder="e.g., Bengaluru"
              className="sw-input py-2"
              {...register('startLocation')}
            />
            {errors.startLocation && (
              <p className="mt-1 text-xs text-rose-500">{errors.startLocation.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="trip-dest" className="mb-1 block text-sm font-medium text-sw-text">
              Destination
            </label>
            <input
              id="trip-dest"
              type="text"
              placeholder="e.g., Coorg"
              className="sw-input py-2"
              {...register('destination')}
            />
            {errors.destination && (
              <p className="mt-1 text-xs text-rose-500">{errors.destination.message}</p>
            )}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="trip-start-date" className="mb-1 block text-sm font-medium text-sw-text">
              Start date
            </label>
            <input
              id="trip-start-date"
              type="date"
              className="sw-input py-2"
              {...register('startDate')}
            />
            {errors.startDate && (
              <p className="mt-1 text-xs text-rose-500">{errors.startDate.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="trip-end-date" className="mb-1 block text-sm font-medium text-sw-text">
              End date
            </label>
            <input
              id="trip-end-date"
              type="date"
              className="sw-input py-2"
              {...register('endDate')}
            />
            {errors.endDate && (
              <p className="mt-1 text-xs text-rose-500">{errors.endDate.message}</p>
            )}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="trip-purpose" className="mb-1 block text-sm font-medium text-sw-text">
              Purpose
            </label>
            <Controller
              control={control}
              name="purpose"
              render={({ field }) => (
                <Select
                  id="trip-purpose"
                  value={field.value}
                  onChange={field.onChange}
                  options={TRIP_PURPOSES}
                />
              )}
            />
          </div>

          <div>
            <label htmlFor="trip-transport" className="mb-1 block text-sm font-medium text-sw-text">
              Transport
            </label>
            <Controller
              control={control}
              name="transportType"
              render={({ field }) => (
                <Select
                  id="trip-transport"
                  value={field.value}
                  onChange={field.onChange}
                  options={TRANSPORT_TYPES}
                />
              )}
            />
          </div>

          <div>
            <label htmlFor="trip-status" className="mb-1 block text-sm font-medium text-sw-text">
              Status
            </label>
            <Controller
              control={control}
              name="status"
              render={({ field }) => (
                <Select
                  id="trip-status"
                  value={field.value}
                  onChange={field.onChange}
                  options={TRIP_STATUSES}
                />
              )}
            />
          </div>
        </div>

        <div className="grid gap-3 rounded-xl border border-sw-border bg-sw-brandSoft p-3.5 sm:grid-cols-3">
          <div>
            <label htmlFor="trip-odo-start" className="mb-1 block text-xs font-medium text-sw-text">
              Start odometer (km)
            </label>
            <input
              id="trip-odo-start"
              type="number"
              min="0"
              placeholder="Optional"
              className="sw-input py-1.5"
              {...register('startOdometer')}
            />
          </div>

          <div>
            <label htmlFor="trip-odo-end" className="mb-1 block text-xs font-medium text-sw-text">
              End odometer (km)
            </label>
            <input
              id="trip-odo-end"
              type="number"
              min="0"
              placeholder="Optional"
              className="sw-input py-1.5"
              {...register('endOdometer')}
            />
            {errors.endOdometer && (
              <p className="mt-1 text-xs text-rose-500">{errors.endOdometer.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="trip-dist" className="mb-1 block text-xs font-medium text-sw-text">
              Total distance (km)
            </label>
            <input
              id="trip-dist"
              type="number"
              min="0"
              placeholder={autoDist ? `Auto: ${autoDist} km` : 'Optional'}
              className="sw-input py-1.5"
              {...register('totalDistanceKm')}
            />
          </div>
        </div>

        <div>
          <label htmlFor="trip-desc" className="mb-1 block text-sm font-medium text-sw-text">
            Description
          </label>
          <textarea
            id="trip-desc"
            rows={2}
            placeholder="Highlights, route notes, companions..."
            className="sw-input py-2"
            {...register('description')}
          />
        </div>

        <div>
          <label htmlFor="trip-photos" className="mb-1 block text-sm font-medium text-sw-text">
            Photo URLs (optional, one per line)
          </label>
          <textarea
            id="trip-photos"
            rows={2}
            placeholder="https://example.com/trip-photo.jpg"
            className="sw-input py-2 text-xs"
            {...register('photosText')}
          />
        </div>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {isEditing ? 'Save Changes' : 'Create Trip'}
          </Button>
        </div>
      </form>
    </BottomSheet>
  );
}
