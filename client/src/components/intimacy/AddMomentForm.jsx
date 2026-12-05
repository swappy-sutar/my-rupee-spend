import { ChevronDown, ChevronUp, Eye, EyeOff, Loader2, Lock, MapPin, Minus, Plus, ShieldCheck, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useAuthStore } from '../../store/useAuthStore';
import { toDateInputValue } from '../../utils/dateUtils';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { TimePicker } from '../ui/TimePicker';
import { ConfirmationModal } from './ConfirmationModal';
import { ExperienceRating } from './ExperienceRating';
import { LocationSelector } from './LocationSelector';
import { MoodSelector } from './MoodSelector';
import { PrivacySelector } from './PrivacySelector';
import { ProductSelector } from './ProductSelector';
import { ProtectionSelector } from './ProtectionSelector';

function toTimeInput(isoDate, hasTime) {
  if (!isoDate || !hasTime) return '';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function buildDateRangeList(startYmd, endYmd) {
  if (!startYmd || !endYmd || endYmd <= startYmd) return [];
  const start = new Date(`${startYmd}T00:00:00Z`);
  const end = new Date(`${endYmd}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return [];
  const dates = [];
  const cursor = new Date(start);
  while (cursor <= end && dates.length < 31) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dates;
}

function formatShortDay(ymd) {
  const d = new Date(`${ymd}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return ymd;
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'UTC',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function AddMomentForm({
  initialRecord = null,
  partners = [],
  isSubmitting = false,
  submitError = '',
  onSubmitRecord,
  onCancel,
}) {
  const userTimezone = useAuthStore((s) => s.user?.timezone || 'Asia/Kolkata');
  const isEditing = Boolean(initialRecord?.id);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    clearErrors,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      recordDate: toDateInputValue(null, userTimezone),
      endDate: '',
      recordTime: '',
      partnerId: '',
      roundsCount: '',
      locationType: null,
      locationLabel: '',
      protectionMethods: [],
      productsUsed: [],
      customProducts: [],
      notes: '',
      experienceRating: null,
      tags: [],
      visibility: 'private',
    },
  });

  const [showMoreDetails, setShowMoreDetails] = useState(Boolean(initialRecord?.id));
  const [showNotesField, setShowNotesField] = useState(Boolean(initialRecord?.notes));
  const [confirmShareOpen, setConfirmShareOpen] = useState(false);
  const [dailyRoundsMap, setDailyRoundsMap] = useState({});

  useEffect(() => {
    const virtualFields = [
      'recordTime',
      'partnerId',
      'locationLabel',
      'protectionMethods',
      'productsUsed',
      'customProducts',
      'experienceRating',
      'tags',
      'visibility',
    ];
    virtualFields.forEach((field) => register(field));
    register('locationType', { required: 'Please select a place' });
  }, [register]);

  useEffect(() => {
    if (!initialRecord) return;
    reset({
      recordDate: toDateInputValue(initialRecord.recordDate, userTimezone),
      endDate: initialRecord.endDate
        ? toDateInputValue(initialRecord.endDate, userTimezone)
        : '',
      recordTime: toTimeInput(initialRecord.recordDate, initialRecord.hasTime),
      partnerId: initialRecord.partnerId || '',
      roundsCount: initialRecord.roundsCount ? String(initialRecord.roundsCount) : '',
      locationType: initialRecord.locationType || null,
      locationLabel: initialRecord.locationLabel || '',
      protectionMethods: initialRecord.protectionMethods || [],
      productsUsed: initialRecord.productsUsed || [],
      customProducts: initialRecord.customProducts || [],
      notes: initialRecord.notes || '',
      experienceRating: initialRecord.experienceRating ?? null,
      tags: initialRecord.tags || [],
      visibility: initialRecord.visibility || 'private',
    });
    const nextMap = {};
    for (const item of initialRecord.dailyRounds || []) {
      if (item.date) nextMap[item.date] = Number(item.rounds || 0);
    }
    setDailyRoundsMap(nextMap);
    setShowNotesField(Boolean(initialRecord.notes));
  }, [initialRecord, reset, userTimezone]);

  const setField = (name, val) =>
    setValue(name, val, { shouldDirty: true, shouldTouch: true, shouldValidate: true });

  const recordDate = watch('recordDate');
  const endDate = watch('endDate');
  const recordTime = watch('recordTime');
  const partnerId = watch('partnerId');
  const locationType = watch('locationType');
  const locationLabel = watch('locationLabel');
  const protectionMethods = watch('protectionMethods');
  const productsUsed = watch('productsUsed');
  const customProducts = watch('customProducts');
  const experienceRating = watch('experienceRating');
  const tags = watch('tags');
  const visibility = watch('visibility');

  const rangeDates = useMemo(() => buildDateRangeList(recordDate, endDate), [recordDate, endDate]);
  const isMultiDay = rangeDates.length > 1;
  const totalDailyRounds = useMemo(
    () => rangeDates.reduce((sum, d) => sum + Number(dailyRoundsMap[d] || 0), 0),
    [rangeDates, dailyRoundsMap]
  );

  const selectedPartner = partners.find((p) => p.partnerId === partnerId);
  const hasMutualConsent = Boolean(selectedPartner?.mutualConsentActive);

  const handleVisibilityChange = (nextMode) => {
    if (nextMode === 'shared' && visibility !== 'shared') {
      setConfirmShareOpen(true);
    } else {
      setField('visibility', nextMode);
    }
  };

  const onFormSubmit = (values) => {
    if (values.endDate && values.endDate < values.recordDate) {
      setError('endDate', { type: 'validate', message: 'End date cannot be before start date' });
      return;
    }
    if (!values.locationType) {
      setError('locationType', { type: 'required', message: 'Please select a place' });
      return;
    }
    if (values.locationType === 'custom' && !values.locationLabel?.trim()) {
      setError('locationLabel', { type: 'required', message: 'Please enter a custom place name' });
      return;
    }

    const hasTime = Boolean(values.recordTime);
    const isoDate = hasTime
      ? new Date(`${values.recordDate}T${values.recordTime}:00`).toISOString()
      : new Date(`${values.recordDate}T12:00:00.000Z`).toISOString();

    const parsedRounds = values.roundsCount ? Number(values.roundsCount) : null;
    const dailyRoundsPayload = isMultiDay
      ? rangeDates.map((d) => ({
          date: d,
          rounds: Math.max(0, Math.min(50, Math.round(Number(dailyRoundsMap[d] || 0)))),
        }))
      : [];

    onSubmitRecord({
      recordDate: isoDate,
      endDate: isMultiDay
        ? new Date(`${values.endDate}T12:00:00.000Z`).toISOString()
        : null,
      hasTime,
      dailyRounds: dailyRoundsPayload,
      partnerId: values.partnerId || null,
      locationType: values.locationType || null,
      locationLabel: values.locationLabel?.trim() || null,
      roundsCount: isMultiDay
        ? totalDailyRounds
        : parsedRounds && parsedRounds >= 1
        ? Math.round(parsedRounds)
        : null,
      protectionMethods: values.protectionMethods || [],
      productsUsed: values.productsUsed || [],
      customProducts: values.customProducts || [],
      notes: values.notes?.trim() || null,
      experienceRating: values.experienceRating ?? null,
      tags: values.tags || [],
      visibility: values.visibility || 'private',
    });
  };

  return (
    <form onSubmit={handleSubmit(onFormSubmit)} noValidate className="space-y-4">
      {submitError && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-400">
          {submitError}
        </div>
      )}

      {/* Date, Time, Partner & Rounds */}
      <section className="space-y-3.5">

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="int-date"
              className="mb-1 block text-xs font-medium"
              style={{ color: 'var(--rm-muted)' }}
            >
              Start Date *
            </label>
            <input
              id="int-date"
              type="date"
              {...register('recordDate', { required: 'Start date is required' })}
              className="sw-input w-full py-2 text-sm"
            />
            {errors.recordDate && (
              <p className="mt-1 text-[11px] text-rose-400">{errors.recordDate.message}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="int-end-date"
              className="mb-1 block text-xs font-medium"
              style={{ color: 'var(--rm-muted)' }}
            >
              End Date (optional)
            </label>
            <input
              id="int-end-date"
              type="date"
              min={recordDate || undefined}
              {...register('endDate', {
                onChange: () => clearErrors('endDate'),
              })}
              className="sw-input w-full py-2 text-sm"
            />
            {errors.endDate && (
              <p className="mt-1 text-[11px] text-rose-400">{errors.endDate.message}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="int-time"
              className="mb-1 block text-xs font-medium"
              style={{ color: 'var(--rm-muted)' }}
            >
              Time (optional)
            </label>
            <TimePicker
              id="int-time"
              value={recordTime}
              onChange={(val) => setField('recordTime', val)}
              placeholder="Select time"
            />
          </div>

          <div>
            <label
              className="mb-1 block text-xs font-medium"
              style={{ color: 'var(--rm-muted)' }}
            >
              Partner (optional)
            </label>
            <Select
              ariaLabel="Partner"
              romance
              value={partnerId}
              onChange={(val) => setField('partnerId', val)}
              placeholder="Keep for myself"
              options={[
                { value: '', label: 'Keep for myself' },
                ...partners.map((p) => ({
                  value: p.partnerId,
                  label: p.name,
                })),
              ]}
            />
          </div>
        </div>

        {!isMultiDay ? (
          <div>
            <label
              htmlFor="int-rounds"
              className="mb-1 block text-xs font-medium"
              style={{ color: 'var(--rm-muted)' }}
            >
              Rounds (optional)
            </label>
            <input
              id="int-rounds"
              type="number"
              min="1"
              max="50"
              placeholder="e.g., 1"
              {...register('roundsCount')}
              className="sw-input w-full py-2 text-sm sm:max-w-xs"
            />
          </div>
        ) : (
          <div
            className="space-y-2.5 rounded-2xl border bg-black/10 p-3.5"
            style={{ borderColor: 'var(--rm-border)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold" style={{ color: 'var(--rm-text)' }}>
                  How many rounds each day?
                </p>
                <p className="text-[11px]" style={{ color: 'var(--rm-muted)' }}>
                  {rangeDates.length} days selected (up to 31 days per entry)
                </p>
              </div>
              <span
                className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                style={{
                  backgroundColor: 'rgba(244, 114, 182, 0.16)',
                  color: 'var(--rm-pink)',
                }}
              >
                Total: {totalDailyRounds} round{totalDailyRounds === 1 ? '' : 's'}
              </span>
            </div>

            <div className="space-y-2">
              {rangeDates.map((dKey) => {
                const count = Number(dailyRoundsMap[dKey] || 0);
                return (
                  <div
                    key={dKey}
                    style={{ borderColor: 'var(--rm-border)' }}
                    className="flex items-center justify-between gap-3 rounded-xl border bg-black/10 px-3 py-2"
                  >
                    <span className="text-xs font-medium" style={{ color: 'var(--rm-text)' }}>
                      {formatShortDay(dKey)}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setDailyRoundsMap((prev) => ({
                            ...prev,
                            [dKey]: Math.max(0, Number(prev[dKey] || 0) - 1),
                          }))
                        }
                        aria-label={`Decrease rounds for ${dKey}`}
                        style={{ borderColor: 'var(--rm-border)', color: 'var(--rm-muted)' }}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border hover:opacity-80"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <input
                        type="number"
                        min="0"
                        max="50"
                        value={count}
                        onChange={(e) => {
                          const val = Math.max(0, Math.min(50, Number(e.target.value || 0)));
                          setDailyRoundsMap((prev) => ({ ...prev, [dKey]: val }));
                        }}
                        aria-label={`Rounds for ${dKey}`}
                        className="sw-input w-14 py-1 text-center text-xs font-semibold tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setDailyRoundsMap((prev) => ({
                            ...prev,
                            [dKey]: Math.min(50, Number(prev[dKey] || 0) + 1),
                          }))
                        }
                        aria-label={`Increase rounds for ${dKey}`}
                        style={{ borderColor: 'var(--rm-border)', color: 'var(--rm-pink)' }}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border hover:opacity-80"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Where did it happen? (Mandatory) */}
      <section className="space-y-2.5 border-t border-[var(--rm-border)] pt-3.5">
        <div className="flex items-center gap-2">
          <MapPin className="h-3.5 w-3.5 text-pink-400" />
          <h2 className="text-xs font-semibold" style={{ color: 'var(--rm-text)' }}>
            Where did it happen? *
          </h2>
        </div>
        <LocationSelector
          locationType={locationType}
          locationLabel={locationLabel}
          onChangeType={(val) => {
            setField('locationType', val);
            clearErrors('locationType');
            if (val !== 'custom') clearErrors('locationLabel');
          }}
          onChangeLabel={(val) => {
            setField('locationLabel', val);
            if (val?.trim()) clearErrors('locationLabel');
          }}
        />
        {(errors.locationType || errors.locationLabel) && (
          <p className="text-[11px] text-rose-400">
            {errors.locationType?.message || errors.locationLabel?.message}
          </p>
        )}
      </section>

      {/* Keep this between us */}
      <section className="space-y-2.5 border-t border-[var(--rm-border)] pt-3.5">
        <div className="flex items-center gap-2">
          <Lock className="h-3.5 w-3.5 text-pink-400" />
          <h2 className="text-xs font-semibold" style={{ color: 'var(--rm-text)' }}>
            Keep this between us
          </h2>
        </div>
        <PrivacySelector
          value={visibility}
          onChange={handleVisibilityChange}
          hasPartnerSelected={Boolean(partnerId)}
          hasMutualConsent={hasMutualConsent}
        />
      </section>

      <button
        type="button"
        onClick={() => setShowMoreDetails((prev) => !prev)}
        className="inline-flex items-center gap-1.5 text-xs font-medium transition hover:opacity-85"
        style={{ color: 'var(--rm-pink)' }}
      >
        {showMoreDetails ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        <span>
          {showMoreDetails
            ? 'Hide mood, protection & notes'
            : 'Add mood, protection & notes'}
        </span>
      </button>

      {showMoreDetails && (
        <div className="space-y-4">
          {/* Set the Mood */}
          <section className="space-y-3 border-t border-[var(--rm-border)] pt-4">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-pink-400" />
              <h2 className="text-sm font-semibold" style={{ color: 'var(--rm-text)' }}>
                Set the Mood
              </h2>
            </div>
            <MoodSelector tags={tags} onChange={(val) => setField('tags', val)} />
          </section>

          {/* Protection & Products */}
          <section className="space-y-3.5 border-t border-[var(--rm-border)] pt-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <h2 className="text-sm font-semibold" style={{ color: 'var(--rm-text)' }}>
                Protection &amp; Essentials (optional)
              </h2>
            </div>
            <ProtectionSelector
              value={protectionMethods}
              onChange={(val) => setField('protectionMethods', val)}
            />
            <div className="border-t pt-3" style={{ borderColor: 'var(--rm-border)' }}>
              <p className="mb-2 text-xs font-medium" style={{ color: 'var(--rm-muted)' }}>
                Products Used
              </p>
              <ProductSelector
                productsUsed={productsUsed}
                customProducts={customProducts}
                onChangeProducts={(val) => setField('productsUsed', val)}
                onChangeCustomProducts={(val) => setField('customProducts', val)}
              />
            </div>
          </section>

          {/* How was the moment? & Whispered Note */}
          <section className="space-y-3.5 border-t border-[var(--rm-border)] pt-4">
            <ExperienceRating
              value={experienceRating}
              onChange={(val) => setField('experienceRating', val)}
            />

            <div className="flex items-center justify-between gap-2 pt-1">
              <div>
                <h3 className="text-xs font-semibold" style={{ color: 'var(--rm-text)' }}>
                  Whispered Note (optional)
                </h3>
                <p className="text-[11px]" style={{ color: 'var(--rm-muted)' }}>
                  Encrypted at rest with AES-256-GCM.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNotesField((prev) => !prev)}
                style={{ borderColor: 'var(--rm-border)', color: 'var(--rm-muted)' }}
                className="inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-medium transition hover:opacity-80"
              >
                {showNotesField ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                <span>{showNotesField ? 'Hide' : 'Write Note'}</span>
              </button>
            </div>

            {showNotesField && (
              <textarea
                rows={2}
                placeholder="Write a secret note to remember..."
                maxLength={2000}
                {...register('notes')}
                className="sw-input w-full py-2 text-sm"
              />
            )}
          </section>
        </div>
      )}

      <div className="flex items-center justify-end gap-2.5 pt-2">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <button
          type="submit"
          disabled={isSubmitting || (visibility === 'shared' && (!partnerId || !hasMutualConsent))}
          className="rm-cta inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm disabled:opacity-50"
        >
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>
            {isSubmitting
              ? 'Saving...'
              : isEditing
              ? 'Update Moment'
              : visibility === 'shared'
              ? 'Save Shared Moment'
              : 'Save Private Moment'}
          </span>
        </button>
      </div>

      <ConfirmationModal
        isOpen={confirmShareOpen}
        title="Share This Moment?"
        message="Only your explicitly consenting partner will be able to view this entry. You can revoke sharing anytime."
        confirmLabel="Share Moment"
        isDestructive={false}
        onConfirm={() => {
          setField('visibility', 'shared');
          setConfirmShareOpen(false);
        }}
        onCancel={() => setConfirmShareOpen(false)}
      />
    </form>
  );
}
