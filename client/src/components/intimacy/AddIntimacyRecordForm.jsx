import { Eye, EyeOff, Plus, Star, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useAuthStore } from '../../store/useAuthStore';
import { toDateInputValue } from '../../utils/dateUtils';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { TimePicker } from '../ui/TimePicker';
import { ConfirmationModal } from './ConfirmationModal';
import { LocationSelector } from './LocationSelector';
import { PrivacySelector } from './PrivacySelector';
import { ProductSelector } from './ProductSelector';
import { ProtectionSelector } from './ProtectionSelector';

function toTimeInput(isoDate, hasTime) {
  if (!isoDate || !hasTime) return '';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function AddIntimacyRecordForm({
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

  const [tagInput, setTagInput] = useState('');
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

  const setField = (name, val) => setValue(name, val, { shouldDirty: true, shouldTouch: true });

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

  const handleAddTag = () => {
    const clean = tagInput.trim();
    if (!clean) return;
    if (!tags.includes(clean) && tags.length < 12) {
      setField('tags', [...tags, clean]);
    }
    setTagInput('');
  };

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
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-500">
          {submitError}
        </div>
      )}

      {/* Section A: Basic Details */}
      <section className="sw-card space-y-4 p-4 sm:p-5">
        <div>
          <h2 className="text-sm font-semibold text-sw-text">Basic Details</h2>
          <p className="text-[11px] text-sw-muted">Only the date is required; all other fields are optional.</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="int-date" className="mb-1 block text-xs font-medium text-sw-muted">
              Date *
            </label>
            <input
              id="int-date"
              type="date"
              {...register('recordDate', { required: 'Date is required' })}
              className="sw-input w-full py-2 text-sm"
            />
            {errors.recordDate && (
              <p className="mt-1 text-[11px] text-rose-500">{errors.recordDate.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="int-time" className="mb-1 block text-xs font-medium text-sw-muted">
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
            <label className="mb-1 block text-xs font-medium text-sw-muted">
              Partner (optional)
            </label>
            <Select
              ariaLabel="Partner"
              value={partnerId}
              onChange={(val) => setField('partnerId', val)}
              placeholder="No partner selected"
              options={[
                { value: '', label: 'No partner selected' },
                ...partners.map((p) => ({
                  value: p.partnerId,
                  label: `${p.name} (${p.email})`,
                })),
              ]}
            />
          </div>

          <div>
            <label htmlFor="int-rounds" className="mb-1 block text-xs font-medium text-sw-muted">
              Number of Rounds (optional)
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

      {/* Section B: Location */}
      <section className="sw-card space-y-3 p-4 sm:p-5">
        <div>
          <h2 className="text-sm font-semibold text-sw-text">Location (optional)</h2>
          <p className="text-[11px] text-sw-muted">GPS coordinates are never collected.</p>
        </div>
        <LocationSelector
          locationType={locationType}
          locationLabel={locationLabel}
          onChangeType={(val) => setField('locationType', val)}
          onChangeLabel={(val) => setField('locationLabel', val)}
        />
      </section>

      {/* Section C: Protection */}
      <section className="sw-card space-y-3 p-4 sm:p-5">
        <h2 className="text-sm font-semibold text-sw-text">Protection (optional)</h2>
        <ProtectionSelector
          value={protectionMethods}
          onChange={(val) => setField('protectionMethods', val)}
        />
      </section>

      {/* Section D: Products Used */}
      <section className="sw-card space-y-3 p-4 sm:p-5">
        <h2 className="text-sm font-semibold text-sw-text">Products Used (optional)</h2>
        <ProductSelector
          productsUsed={productsUsed}
          customProducts={customProducts}
          onChangeProducts={(val) => setField('productsUsed', val)}
          onChangeCustomProducts={(val) => setField('customProducts', val)}
        />
      </section>

      {/* Section E: Personal Notes */}
      <section className="sw-card space-y-3.5 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-sw-text">Personal Notes (optional)</h2>
            <p className="text-[11px] text-sw-muted">Encrypted at rest for your privacy.</p>
          </div>
          <button
            type="button"
            onClick={() => setShowNotesField((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-xl border border-sw-border bg-sw-bg px-2.5 py-1 text-[11px] font-medium text-sw-muted hover:text-sw-text"
          >
            {showNotesField ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span>{showNotesField ? 'Hide' : 'Write Note'}</span>
          </button>
        </div>

        {showNotesField && (
          <textarea
            rows={3}
            placeholder="Write a private journal note..."
            maxLength={2000}
            {...register('notes')}
            className="sw-input w-full py-2 text-sm"
          />
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-medium text-sw-muted">Experience Rating</span>
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => {
              const active = Number(experienceRating || 0) >= star;
              return (
                <button
                  key={star}
                  type="button"
                  onClick={() =>
                    setField('experienceRating', experienceRating === star ? null : star)
                  }
                  aria-label={`Rate ${star} out of 5`}
                  className={`rounded-lg p-1.5 transition ${
                    active ? 'text-sw-primary' : 'text-sw-muted/40 hover:text-sw-muted'
                  }`}
                >
                  <Star className={`h-4.5 w-4.5 ${active ? 'fill-current' : ''}`} />
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddTag();
                }
              }}
              placeholder="Add optional tag (e.g., weekend, romantic)"
              maxLength={40}
              className="sw-input flex-1 py-2 text-xs"
            />
            <button
              type="button"
              onClick={handleAddTag}
              className="sw-btn-secondary inline-flex shrink-0 items-center gap-1 px-3 py-2 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tag</span>
            </button>
          </div>
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {tags.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1 rounded-full border border-sw-border bg-sw-bg px-2.5 py-0.5 text-xs text-sw-text"
                >
                  <span>#{t}</span>
                  <button
                    type="button"
                    onClick={() => setField('tags', tags.filter((x) => x !== t))}
                    aria-label={`Remove tag ${t}`}
                    className="rounded-full p-0.5 text-sw-muted hover:text-sw-text"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Section F: Privacy Settings */}
      <section className="sw-card space-y-3 p-4 sm:p-5">
        <h2 className="text-sm font-semibold text-sw-text">Privacy &amp; Visibility</h2>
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
        <Button
          type="submit"
          isLoading={isSubmitting}
          disabled={visibility === 'shared' && (!partnerId || !hasMutualConsent)}
          className="w-full sm:w-auto"
        >
          {isEditing
            ? 'Update Record'
            : visibility === 'shared'
            ? 'Save Shared Record'
            : 'Save Private Record'}
        </Button>
      </div>

      <ConfirmationModal
        isOpen={confirmShareOpen}
        title="Enable Sharing for This Record?"
        message="Your explicitly consenting partner will be able to view this record (excluding private edits). You can revoke sharing at any time."
        confirmLabel="Share Record"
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
