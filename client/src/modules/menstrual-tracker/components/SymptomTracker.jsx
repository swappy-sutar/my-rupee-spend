import { Activity, BatteryCharging, Calendar, CheckCircle2, Loader2, Moon, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { PHYSICAL_SYMPTOM_OPTIONS } from '../constants/menstrualConstants';
import { getTodayIstYmd } from '../utils/cycleUtils';
import { FlowSelector } from './FlowSelector';
import { MoodSelector } from './MoodSelector';

export function SymptomTracker({
  selectedDate,
  onChangeDate,
  existingRecord = null,
  isSubmitting = false,
  onSave,
  onRequestDelete = null,
}) {
  const todayYmd = getTodayIstYmd();

  const [symptoms, setSymptoms] = useState([]);
  const [mood, setMood] = useState([]);
  const [flow, setFlow] = useState(null);
  const [painLevel, setPainLevel] = useState(0);
  const [energyLevel, setEnergyLevel] = useState(3);
  const [sleepQuality, setSleepQuality] = useState(3);
  const [notes, setNotes] = useState('');
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (existingRecord) {
      setSymptoms(existingRecord.symptoms || []);
      setMood(existingRecord.mood || []);
      setFlow(existingRecord.flow || null);
      setPainLevel(existingRecord.painLevel ?? 0);
      setEnergyLevel(existingRecord.energyLevel ?? 3);
      setSleepQuality(existingRecord.sleepQuality ?? 3);
      setNotes(existingRecord.notes || '');
    } else {
      setSymptoms([]);
      setMood([]);
      setFlow(null);
      setPainLevel(0);
      setEnergyLevel(3);
      setSleepQuality(3);
      setNotes('');
    }
    setValidationError('');
  }, [existingRecord, selectedDate]);

  const toggleSymptom = (val) => {
    setSymptoms((prev) =>
      prev.includes(val) ? prev.filter((item) => item !== val) : [...prev, val]
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setValidationError('');
    if (!selectedDate) {
      setValidationError('Please select a date.');
      return;
    }
    if (selectedDate > todayYmd) {
      setValidationError('Cannot log symptoms for a future date.');
      return;
    }

    onSave({
      date: selectedDate,
      symptoms,
      mood,
      flow: flow || null,
      painLevel: Number(painLevel),
      energyLevel: Number(energyLevel),
      sleepQuality: Number(sleepQuality),
      notes: notes.trim() ? notes.trim() : null,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="mc-card space-y-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-9 w-9 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--mc-lavender)', color: 'var(--mc-pink)' }}
          >
            <Activity className="h-4.5 w-4.5" />
          </span>
          <div>
            <h2 className="text-base font-bold" style={{ color: 'var(--mc-text)' }}>
              {existingRecord ? 'Edit Daily Log' : 'Log Daily Symptoms'}
            </h2>
            <p className="text-xs" style={{ color: 'var(--mc-muted)' }}>
              {existingRecord
                ? 'Updating the existing log for this date prevents duplicate records.'
                : 'Select a date and track how your body and mood feel today.'}
            </p>
          </div>
        </div>

        <div className="w-full sm:w-auto">
          <label htmlFor="mc-symptom-date" className="sr-only">
            Date
          </label>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0" style={{ color: 'var(--mc-primary)' }} />
            <input
              id="mc-symptom-date"
              type="date"
              max={todayYmd}
              value={selectedDate}
              onChange={(e) => onChangeDate(e.target.value)}
              className="sw-input py-1.5 text-xs sm:text-sm"
            />
          </div>
        </div>
      </div>

      {validationError && (
        <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-500">
          {validationError}
        </div>
      )}

      <div className="space-y-2">
        <p className="text-xs font-semibold" style={{ color: 'var(--mc-text)' }}>
          Physical Symptoms
        </p>
        <div className="flex flex-wrap gap-1.5 sm:gap-2">
          {PHYSICAL_SYMPTOM_OPTIONS.map((opt) => {
            const active = symptoms.includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => toggleSymptom(opt.value)}
                className="rounded-full border px-3 py-1.5 text-xs font-medium transition-all"
                style={{
                  borderColor: active ? 'var(--mc-pink)' : 'var(--mc-border)',
                  backgroundColor: active ? 'var(--mc-lavender)' : 'var(--mc-surface)',
                  color: active ? 'var(--mc-text)' : 'var(--mc-muted)',
                  boxShadow: active ? '0 0 0 1px var(--mc-pink)' : 'none',
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold" style={{ color: 'var(--mc-text)' }}>
          Mood &amp; Emotions
        </p>
        <MoodSelector value={mood} onChange={setMood} />
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold" style={{ color: 'var(--mc-text)' }}>
          Flow Tracking
        </p>
        <FlowSelector value={flow} onChange={setFlow} includeNoFlow />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div
          className="rounded-xl border p-3.5"
          style={{ borderColor: 'var(--mc-border)', backgroundColor: 'var(--mc-lavender)' }}
        >
          <div className="mb-2 flex items-center justify-between text-xs font-semibold">
            <span style={{ color: 'var(--mc-text)' }}>Pain Intensity</span>
            <span style={{ color: 'var(--mc-rose)' }}>{painLevel} / 10</span>
          </div>
          <input
            type="range"
            min={0}
            max={10}
            value={painLevel}
            onChange={(e) => setPainLevel(Number(e.target.value))}
            aria-label="Pain intensity"
            className="w-full accent-[#FB7185]"
          />
          <div className="mt-1 flex justify-between text-[10px]" style={{ color: 'var(--mc-muted)' }}>
            <span>None (0)</span>
            <span>Severe (10)</span>
          </div>
        </div>

        <div
          className="rounded-xl border p-3.5"
          style={{ borderColor: 'var(--mc-border)', backgroundColor: 'var(--mc-lavender)' }}
        >
          <div className="mb-2 flex items-center justify-between text-xs font-semibold">
            <span className="flex items-center gap-1" style={{ color: 'var(--mc-text)' }}>
              <BatteryCharging className="h-3.5 w-3.5" style={{ color: 'var(--mc-primary)' }} />
              Energy Level
            </span>
            <span style={{ color: 'var(--mc-primary)' }}>{energyLevel} / 5</span>
          </div>
          <div className="grid grid-cols-5 gap-1">
            {[1, 2, 3, 4, 5].map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setEnergyLevel(lvl)}
                className="rounded-lg border py-1.5 text-xs font-semibold transition"
                style={{
                  borderColor: energyLevel === lvl ? 'var(--mc-primary)' : 'var(--mc-border)',
                  backgroundColor:
                    energyLevel === lvl ? 'var(--mc-primary)' : 'var(--mc-surface)',
                  color: energyLevel === lvl ? '#ffffff' : 'var(--mc-text)',
                }}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        <div
          className="rounded-xl border p-3.5"
          style={{ borderColor: 'var(--mc-border)', backgroundColor: 'var(--mc-lavender)' }}
        >
          <div className="mb-2 flex items-center justify-between text-xs font-semibold">
            <span className="flex items-center gap-1" style={{ color: 'var(--mc-text)' }}>
              <Moon className="h-3.5 w-3.5" style={{ color: 'var(--mc-pink)' }} />
              Sleep Quality
            </span>
            <span style={{ color: 'var(--mc-pink)' }}>{sleepQuality} / 5</span>
          </div>
          <div className="grid grid-cols-5 gap-1">
            {[1, 2, 3, 4, 5].map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setSleepQuality(lvl)}
                className="rounded-lg border py-1.5 text-xs font-semibold transition"
                style={{
                  borderColor: sleepQuality === lvl ? 'var(--mc-pink)' : 'var(--mc-border)',
                  backgroundColor:
                    sleepQuality === lvl ? 'var(--mc-pink)' : 'var(--mc-surface)',
                  color: sleepQuality === lvl ? '#ffffff' : 'var(--mc-text)',
                }}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div>
        <label
          htmlFor="mc-symptom-notes"
          className="mb-1.5 block text-xs font-semibold"
          style={{ color: 'var(--mc-text)' }}
        >
          Personal Notes (optional, encrypted)
        </label>
        <textarea
          id="mc-symptom-notes"
          rows={3}
          maxLength={2000}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Add any private notes about your symptoms, triggers, or rest..."
          className="sw-input resize-y"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div>
          {existingRecord && onRequestDelete && (
            <button
              type="button"
              onClick={onRequestDelete}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-500 transition hover:bg-rose-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete Log</span>
            </button>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="mc-cta inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm disabled:opacity-60"
        >
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <CheckCircle2 className="h-4 w-4" />
          )}
          <span>{existingRecord ? 'Update Daily Log' : 'Save Daily Log'}</span>
        </button>
      </div>
    </form>
  );
}
