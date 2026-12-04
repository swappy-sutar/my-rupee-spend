import { Eye, EyeOff, Flame, Lock, MapPin, ShieldCheck, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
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
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      recordDate: toDateInputValue(null, userTimezone),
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

  const [showNotesField, setShowNotesField] = useState(Boolean(initialRecord?.notes));
  const [confirmShareOpen, setConfirmShareOpen] = useState(false);

  useEffect(() => {
    const virtualFields = [
      'recordTime',
      'partnerId',
      'locationType',
      'locationLabel',
      'protectionMethods',
      'productsUsed',
      'customProducts',
      'experienceRating',
      'tags',
      'visibility',
    ];
    virtualFields.forEach((field) => register(field));
  }, [register]);

  useEffect(() => {
    if (!initialRecord) return;
    reset({
      recordDate: toDateInputValue(initialRecord.recordDate, userTimezone),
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
    setShowNotesField(Boolean(initialRecord.notes));
  }, [initialRecord, reset, userTimezone]);

  const setField = (name, val) => setValue(name, val, { shouldDirty: true, shouldTouch: true });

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
    const hasTime = Boolean(values.recordTime);
    const isoDate = hasTime
      ? new Date(`${values.recordDate}T${values.recordTime}:00`).toISOString()
      : new Date(`${values.recordDate}T12:00:00.000Z`).toISOString();

    const parsedRounds = values.roundsCount ? Number(values.roundsCount) : null;

    onSubmitRecord({
      recordDate: isoDate,
      hasTime,
      partnerId: values.partnerId || null,
      locationType: values.locationType || null,
      locationLabel: values.locationLabel?.trim() || null,
      roundsCount: parsedRounds && parsedRounds >= 1 ? Math.round(parsedRounds) : null,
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
    <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-5">
      {submitError && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-400">
          {submitError}
        </div>
      )}

      {/* Set the Mood & Timing */}
      <section className="rm-card space-y-4 p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <Flame className="h-4 w-4 text-rose-400" />
          <div>
            <h2 className="text-sm font-semibold" style={{ color: 'var(--rm-text)' }}>
              A Little Detail to Remember
            </h2>
            <p className="text-[11px]" style={{ color: 'var(--rm-muted)' }}>
              Only the date is required; everything else is up to you.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="int-date"
              className="mb-1 block text-xs font-medium"
              style={{ color: 'var(--rm-muted)' }}
            >
              Date *
            </label>
            <input
              id="int-date"
              type="date"
              {...register('recordDate', { required: 'Date is required' })}
              className="sw-input w-full py-2 text-sm"
            />
            {errors.recordDate && (
              <p className="mt-1 text-[11px] text-rose-400">{errors.recordDate.message}</p>
            )}
          </div>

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
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label
              className="mb-1 block text-xs font-medium"
              style={{ color: 'var(--rm-muted)' }}
            >
              Partner (optional)
            </label>
            <Select
              ariaLabel="Partner"
              value={partnerId}
              onChange={(val) => setField('partnerId', val)}
              placeholder="Keep for myself"
              options={[
                { value: '', label: 'Keep for myself' },
                ...partners.map((p) => ({
                  value: p.partnerId,
                  label: `${p.name} (${p.email})`,
                })),
              ]}
            />
          </div>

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
              className="sw-input w-full py-2 text-sm"
            />
          </div>
        </div>
      </section>

      {/* Where did it happen? */}
      <section className="rm-card space-y-3 p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-pink-400" />
          <div>
            <h2 className="text-sm font-semibold" style={{ color: 'var(--rm-text)' }}>
              Where did it happen?
            </h2>
            <p className="text-[11px]" style={{ color: 'var(--rm-muted)' }}>
              Manual entry only — GPS coordinates are never collected.
            </p>
          </div>
        </div>
        <LocationSelector
          locationType={locationType}
          locationLabel={locationLabel}
          onChangeType={(val) => setField('locationType', val)}
          onChangeLabel={(val) => setField('locationLabel', val)}
        />
      </section>

      {/* Set the Mood */}
      <section className="rm-card space-y-3 p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-pink-400" />
          <h2 className="text-sm font-semibold" style={{ color: 'var(--rm-text)' }}>
            Set the Mood
          </h2>
        </div>
        <MoodSelector tags={tags} onChange={(val) => setField('tags', val)} />
      </section>

      {/* Protection & Products */}
      <section className="rm-card space-y-4 p-4 sm:p-5">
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
      <section className="rm-card space-y-3.5 p-4 sm:p-5">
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
            rows={3}
            placeholder="Write a secret note to remember..."
            maxLength={2000}
            {...register('notes')}
            className="sw-input w-full py-2 text-sm"
          />
        )}
      </section>

      {/* Keep this between us */}
      <section className="rm-card space-y-3 p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-pink-400" />
          <h2 className="text-sm font-semibold" style={{ color: 'var(--rm-text)' }}>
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

      <div className="grid grid-cols-2 gap-3 pb-4 sm:flex sm:justify-end">
        <Button variant="secondary" onClick={onCancel} className="w-full sm:w-auto">
          Cancel
        </Button>
        <button
          type="submit"
          disabled={isSubmitting || (visibility === 'shared' && (!partnerId || !hasMutualConsent))}
          className="rm-cta w-full px-5 py-2.5 text-sm disabled:opacity-50 sm:w-auto"
        >
          {isSubmitting
            ? 'Saving...'
            : isEditing
            ? 'Update Moment'
            : visibility === 'shared'
            ? 'Save Shared Moment'
            : 'Save Private Moment'}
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
