import { AlertTriangle, Calendar, CheckCircle2, Edit3, Loader2, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { showError, showWarning } from '../../../utils/toast';
import { formatYmdDisplay, getTodayIstYmd } from '../utils/cycleUtils';
import { FlowSelector } from './FlowSelector';

function findOverlappingPeriod(existingPeriods = [], startYmd, endYmd, excludeId = null) {
  if (!startYmd) return null;
  const sorted = [...existingPeriods]
    .filter((p) => !excludeId || p.id !== excludeId)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  const latestExisting = sorted.length > 0 ? sorted[sorted.length - 1] : null;

  for (const existing of sorted) {
    const isLatestExisting = latestExisting && existing.id === latestExisting.id;
    const exEnd = existing.endDate || null;

    if (!endYmd && !exEnd) {
      if (startYmd === existing.startDate) return existing;
      if (isLatestExisting && startYmd > existing.startDate) return existing;
      continue;
    }
    if (!endYmd && exEnd) {
      if (startYmd >= existing.startDate && startYmd <= exEnd) return existing;
      continue;
    }
    if (endYmd && !exEnd) {
      if (existing.startDate >= startYmd && existing.startDate <= endYmd) return existing;
      if (isLatestExisting && endYmd >= existing.startDate) return existing;
      continue;
    }
    if (startYmd <= exEnd && existing.startDate <= endYmd) {
      return existing;
    }
  }
  return null;
}

export function PeriodLogForm({
  initialRecord = null,
  existingPeriods = [],
  serverError = '',
  serverConflictId = null,
  isSubmitting = false,
  onSubmit,
  onUpdateExisting = null,
  onRequestDelete = null,
  onCancel = null,
}) {
  const todayYmd = getTodayIstYmd();

  const [startDate, setStartDate] = useState(initialRecord?.startDate || todayYmd);
  const [isOngoing, setIsOngoing] = useState(
    initialRecord?.id ? Boolean(initialRecord.isOngoing || !initialRecord.endDate) : false
  );
  const [endDate, setEndDate] = useState(initialRecord?.endDate || '');
  const [flow, setFlow] = useState(initialRecord?.flow || null);
  const [notes, setNotes] = useState(initialRecord?.notes || '');
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (initialRecord) {
      setStartDate(initialRecord.startDate || todayYmd);
      setIsOngoing(
        initialRecord.id ? Boolean(initialRecord.isOngoing || !initialRecord.endDate) : false
      );
      setEndDate(initialRecord.endDate || '');
      setFlow(initialRecord.flow || null);
      setNotes(initialRecord.notes || '');
      setValidationError('');
    }
  }, [initialRecord, todayYmd]);

  const effectiveEnd = isOngoing ? null : endDate || null;

  const clientConflict = useMemo(
    () => findOverlappingPeriod(existingPeriods, startDate, effectiveEnd, initialRecord?.id || null),
    [existingPeriods, startDate, effectiveEnd, initialRecord?.id]
  );

  const buildValidatedPayload = () => {
    setValidationError('');

    if (!startDate) {
      const msg = 'Period start date is required.';
      setValidationError(msg);
      showError(msg);
      return null;
    }
    if (startDate > todayYmd) {
      const msg = 'Period start date cannot be in the future.';
      setValidationError(msg);
      showError(msg);
      return null;
    }

    if (effectiveEnd) {
      if (effectiveEnd < startDate) {
        const msg = 'Period end date cannot be earlier than start date.';
        setValidationError(msg);
        showError(msg);
        return null;
      }
      if (effectiveEnd > todayYmd) {
        const msg = 'Period end date cannot be in the future.';
        setValidationError(msg);
        showError(msg);
        return null;
      }
    }

    return {
      startDate,
      endDate: effectiveEnd,
      flow: flow || null,
      notes: notes.trim() ? notes.trim() : null,
    };
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = buildValidatedPayload();
    if (!payload) return;
    if (clientConflict) {
      showWarning('Selected dates overlap an existing period record.');
      return;
    }
    onSubmit(payload, { addAnother: false });
  };

  const handleSaveAndAddAnother = () => {
    const payload = buildValidatedPayload();
    if (!payload) return;
    if (clientConflict) {
      showWarning('Selected dates overlap an existing period record.');
      return;
    }
    onSubmit(payload, {
      addAnother: true,
      resetForm: () => {
        setStartDate('');
        setEndDate('');
        setIsOngoing(false);
        setFlow(null);
        setNotes('');
      },
    });
  };

  const handleUpdateConflict = () => {
    const targetId = clientConflict?.id || serverConflictId;
    if (!targetId || !onUpdateExisting) return;
    const payload = buildValidatedPayload();
    if (!payload) return;
    onUpdateExisting(targetId, payload);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="mc-period-start"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold"
            style={{ color: 'var(--mc-text)' }}
          >
            <Calendar className="h-3.5 w-3.5" style={{ color: 'var(--mc-pink)' }} />
            <span>Start Date *</span>
          </label>
          <input
            id="mc-period-start"
            type="date"
            max={todayYmd}
            required
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="sw-input"
          />
        </div>

        <div>
          <label
            htmlFor="mc-period-end"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold"
            style={{ color: 'var(--mc-text)' }}
          >
            <Calendar className="h-3.5 w-3.5" style={{ color: 'var(--mc-primary)' }} />
            <span>End Date</span>
          </label>
          <input
            id="mc-period-end"
            type="date"
            min={startDate || undefined}
            max={todayYmd}
            disabled={isOngoing}
            value={isOngoing ? '' : endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="sw-input disabled:cursor-not-allowed disabled:opacity-55"
          />
        </div>
      </div>

      <label
        className="flex cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-medium transition"
        style={{
          borderColor: isOngoing ? 'var(--mc-pink)' : 'var(--mc-border)',
          backgroundColor: isOngoing ? 'var(--mc-lavender)' : 'transparent',
          color: 'var(--mc-text)',
        }}
      >
        <input
          type="checkbox"
          checked={isOngoing}
          onChange={(e) => {
            setIsOngoing(e.target.checked);
            if (e.target.checked) setEndDate('');
          }}
          className="h-4 w-4 accent-[#EC4899]"
        />
        <span>My period is currently ongoing (I will log the end date later)</span>
      </label>

      <div className="space-y-2">
        <p className="text-xs font-semibold" style={{ color: 'var(--mc-text)' }}>
          Flow Intensity (optional)
        </p>
        <FlowSelector value={flow} onChange={setFlow} />
      </div>

      <div>
        <label
          htmlFor="mc-period-notes"
          className="mb-1.5 block text-xs font-semibold"
          style={{ color: 'var(--mc-text)' }}
        >
          Private Notes (optional, encrypted)
        </label>
        <textarea
          id="mc-period-notes"
          rows={2}
          maxLength={2000}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="How are you feeling? Any personal notes for this cycle..."
          className="sw-input resize-y"
        />
      </div>

      {(validationError || serverError) && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-500">
          <span>{validationError || serverError}</span>
          {serverConflictId && onUpdateExisting && (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleUpdateConflict}
              className="rounded-lg bg-rose-500 px-3 py-1 text-[11px] font-semibold text-white transition hover:bg-rose-600"
            >
              Update Existing Record
            </button>
          )}
        </div>
      )}

      {clientConflict && !initialRecord?.id && (
        <div
          className="space-y-2 rounded-xl border p-3.5 text-xs"
          style={{
            borderColor: 'rgba(244, 114, 182, 0.45)',
            backgroundColor: 'var(--mc-lavender)',
          }}
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
            <div className="space-y-1">
              <p className="font-semibold" style={{ color: 'var(--mc-text)' }}>
                Matches / overlaps an existing record (
                {formatYmdDisplay(clientConflict.startDate)}
                {clientConflict.endDate ? ` – ${formatYmdDisplay(clientConflict.endDate)}` : ' (Start only)'}
                )
              </p>
              <p style={{ color: 'var(--mc-muted)' }}>
                Pick earlier dates to log a previous cycle, or update that existing record with your
                current entries.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 pl-6">
            {onUpdateExisting && (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleUpdateConflict}
                className="mc-cta inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px]"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Update Existing Record</span>
              </button>
            )}
            <Link
              to={`/menstrual-tracker/log-period?edit=${clientConflict.id}`}
              className="sw-btn-secondary inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-semibold"
            >
              <Edit3 className="h-3 w-3" />
              <span>Open in Edit Mode</span>
            </Link>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
        <div>
          {initialRecord?.id && onRequestDelete && (
            <button
              type="button"
              onClick={onRequestDelete}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-500 transition hover:bg-rose-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="sw-btn-secondary px-4 py-2 text-xs font-semibold sm:text-sm"
            >
              Cancel
            </button>
          )}
          {!initialRecord?.id && (
            <button
              type="button"
              disabled={isSubmitting || Boolean(clientConflict)}
              onClick={handleSaveAndAddAnother}
              className="sw-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold sm:text-sm disabled:opacity-50"
            >
              <span>Save &amp; Add Previous</span>
            </button>
          )}
          <button
            type="submit"
            disabled={isSubmitting || Boolean(clientConflict && !initialRecord?.id)}
            className="mc-cta inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold sm:px-5 sm:py-2.5 sm:text-sm disabled:opacity-50"
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            <span>{initialRecord?.id ? 'Save Changes' : 'Save Period Log'}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
