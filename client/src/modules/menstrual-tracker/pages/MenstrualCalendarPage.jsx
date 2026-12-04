import { Activity, CalendarDays, Droplets, Edit3, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LoadingSkeleton } from '../../../components/ui/LoadingSkeleton';
import { CycleCalendar } from '../components/CycleCalendar';
import { MenstrualHeader } from '../components/MenstrualHeader';
import { PrivacyNotice } from '../components/PrivacyNotice';
import { useMenstrualStore } from '../store/useMenstrualStore';
import {
  formatYmdDisplay,
  getFlowLabel,
  getMoodLabel,
  getSymptomLabel,
  getTodayIstYmd,
} from '../utils/cycleUtils';

export function MenstrualCalendarPage() {
  const { calendar, isLoadingCalendar, fetchCalendar, symptoms, fetchSymptoms } =
    useMenstrualStore();

  const todayYmd = getTodayIstYmd();
  const [todayYear, todayMonth] = todayYmd.split('-').map(Number);

  const [month, setMonth] = useState(todayMonth);
  const [year, setYear] = useState(todayYear);
  const [selectedDate, setSelectedDate] = useState(todayYmd);

  const loadMonth = useCallback(() => {
    fetchCalendar({ month, year });
  }, [fetchCalendar, month, year]);

  useEffect(() => {
    loadMonth();
  }, [loadMonth]);

  useEffect(() => {
    if (selectedDate) {
      fetchSymptoms({ date: selectedDate, limit: 5 });
    }
  }, [fetchSymptoms, selectedDate]);

  const handleStepMonth = (delta) => {
    const d = new Date(year, month - 1 + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth() + 1);
    setSelectedDate('');
  };

  const selectedDayInfo = (calendar?.days || []).find((d) => d.date === selectedDate) || null;
  const selectedDaySymptom = symptoms.find((s) => s.date === selectedDate) || null;

  return (
    <div className="menstrual-theme mc-shell space-y-5 rounded-3xl p-4 pb-24 sm:p-6 lg:pb-8">
      <MenstrualHeader
        title="Cycle Calendar"
        subtitle="Inspect recorded periods, estimated windows, and daily symptoms."
      />

      {calendar && !calendar.hasSufficientPredictionData && (
        <div
          className="mc-card flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
          style={{ backgroundColor: 'var(--mc-lavender)', borderColor: 'var(--mc-border)' }}
        >
          <p style={{ color: 'var(--mc-text)' }}>
            {calendar.isBaselineEstimate ? (
              <>
                Showing an <strong>initial ~28-day baseline estimate</strong> from your last period.
                Log <strong>3+ period start dates</strong> to personalize to your cycle.
              </>
            ) : (
              <>
                Log your first period to see <strong>Expected Period</strong>,{' '}
                <strong>High Fertility</strong>, <strong>Ovulation</strong>, and{' '}
                <strong>Safer Days</strong> on the calendar.
              </>
            )}
          </p>
          <Link
            to="/menstrual-tracker/log-period"
            className="mc-cta inline-flex shrink-0 items-center gap-1.5 px-3 py-1.5 text-[11px]"
          >
            <Droplets className="h-3.5 w-3.5" />
            <span>{calendar.isBaselineEstimate ? 'Log Previous Period' : 'Log Period'}</span>
          </Link>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        {isLoadingCalendar && !calendar ? (
          <LoadingSkeleton count={2} />
        ) : (
          <CycleCalendar
            month={month}
            year={year}
            days={calendar?.days || []}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onPrevMonth={() => handleStepMonth(-1)}
            onNextMonth={() => handleStepMonth(1)}
          />
        )}

        <div className="space-y-4">
          <div className="mc-card space-y-4 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4.5 w-4.5" style={{ color: 'var(--mc-primary)' }} />
                <h2 className="text-sm font-bold sm:text-base" style={{ color: 'var(--mc-text)' }}>
                  {selectedDate ? formatYmdDisplay(selectedDate) : 'Select a Date'}
                </h2>
              </div>
              {selectedDayInfo?.isToday && (
                <span
                  className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                  style={{ backgroundColor: 'var(--mc-lavender)', color: 'var(--mc-primary)' }}
                >
                  Today
                </span>
              )}
            </div>

            {!selectedDate ? (
              <p className="text-xs" style={{ color: 'var(--mc-muted)' }}>
                Tap any date on the calendar to inspect period status and symptom logs.
              </p>
            ) : (
              <>
                <div
                  className="rounded-xl border p-3 text-xs"
                  style={{ borderColor: 'var(--mc-border)', backgroundColor: 'var(--mc-lavender)' }}
                >
                  <p className="font-semibold" style={{ color: 'var(--mc-text)' }}>
                    Period &amp; Cycle Status
                  </p>
                  <div className="mt-1.5 space-y-1" style={{ color: 'var(--mc-muted)' }}>
                    {selectedDayInfo?.isActualPeriod ? (
                      <p className="flex items-center gap-1.5 font-medium text-rose-500">
                        <Droplets className="h-3.5 w-3.5" />
                        <span>
                          Recorded Period Day
                          {selectedDayInfo.periodFlow
                            ? ` (${getFlowLabel(selectedDayInfo.periodFlow)})`
                            : ''}
                          {selectedDayInfo.isPeriodOngoing ? ' • Ongoing' : ''}
                        </span>
                      </p>
                    ) : selectedDayInfo?.isPredictedPeriod ? (
                      <p className="text-rose-500">Expected Period Day (Estimate)</p>
                    ) : selectedDayInfo?.isEstimatedOvulation ? (
                      <p className="flex items-center gap-1.5 text-pink-500">
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>Ovulation Day — High chance of pregnancy (estimate)</span>
                      </p>
                    ) : selectedDayInfo?.isEstimatedFertile ? (
                      <p style={{ color: 'var(--mc-primary)' }}>
                        High Fertility Days — Higher chance of pregnancy (estimate)
                      </p>
                    ) : selectedDayInfo?.isEstimatedSafeDay ? (
                      <div className="space-y-1">
                        <p className="font-medium text-emerald-500">
                          Safer / Lower-Risk Day (Estimate)
                        </p>
                        <p className="text-[11px]" style={{ color: 'var(--mc-muted)' }}>
                          Lower pregnancy chance, but cycle dates can shift — use protection to prevent pregnancy or STIs.
                        </p>
                      </div>
                    ) : (
                      <p>No period recorded on this date.</p>
                    )}
                  </div>
                </div>

                <div
                  className="rounded-xl border p-3 text-xs"
                  style={{ borderColor: 'var(--mc-border)' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="flex items-center gap-1.5 font-semibold" style={{ color: 'var(--mc-text)' }}>
                      <Activity className="h-3.5 w-3.5" style={{ color: 'var(--mc-pink)' }} />
                      <span>Daily Symptoms</span>
                    </p>
                    {selectedDaySymptom?.flow && (
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                        style={{ backgroundColor: 'var(--mc-lavender)', color: 'var(--mc-pink)' }}
                      >
                        {getFlowLabel(selectedDaySymptom.flow)}
                      </span>
                    )}
                  </div>

                  {selectedDaySymptom ? (
                    <div className="mt-2 space-y-2">
                      {selectedDaySymptom.symptoms.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {selectedDaySymptom.symptoms.map((sym) => (
                            <span
                              key={sym}
                              className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                              style={{ backgroundColor: 'var(--mc-lavender)', color: 'var(--mc-text)' }}
                            >
                              {getSymptomLabel(sym)}
                            </span>
                          ))}
                        </div>
                      )}
                      {selectedDaySymptom.mood.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {selectedDaySymptom.mood.map((m) => (
                            <span
                              key={m}
                              className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                              style={{
                                backgroundColor: 'rgba(244, 114, 182, 0.15)',
                                color: 'var(--mc-pink)',
                              }}
                            >
                              {getMoodLabel(m)}
                            </span>
                          ))}
                        </div>
                      )}
                      <p className="text-[11px]" style={{ color: 'var(--mc-muted)' }}>
                        Pain: {selectedDaySymptom.painLevel ?? '—'}/10 • Energy:{' '}
                        {selectedDaySymptom.energyLevel ?? '—'}/5 • Sleep:{' '}
                        {selectedDaySymptom.sleepQuality ?? '—'}/5
                      </p>
                    </div>
                  ) : (
                    <p className="mt-1.5" style={{ color: 'var(--mc-muted)' }}>
                      No daily symptom log recorded for this date.
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {selectedDate <= todayYmd && (
                    <Link
                      to={`/menstrual-tracker/symptoms?date=${selectedDate}`}
                      className="mc-cta inline-flex flex-1 items-center justify-center gap-1.5 px-3 py-2 text-xs"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>{selectedDaySymptom ? 'Update Symptoms' : 'Add Symptoms'}</span>
                    </Link>
                  )}

                  {selectedDayInfo?.periodId ? (
                    <Link
                      to={`/menstrual-tracker/log-period?edit=${selectedDayInfo.periodId}`}
                      className="sw-btn-secondary inline-flex flex-1 items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Edit Period</span>
                    </Link>
                  ) : (
                    selectedDate <= todayYmd && (
                      <Link
                        to={`/menstrual-tracker/log-period?startDate=${selectedDate}`}
                        className="sw-btn-secondary inline-flex flex-1 items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold"
                      >
                        <Droplets className="h-3.5 w-3.5" />
                        <span>Log Period Here</span>
                      </Link>
                    )
                  )}
                </div>
              </>
            )}
          </div>

          <PrivacyNotice disclaimer={calendar?.disclaimer} compact />
        </div>
      </div>
    </div>
  );
}
