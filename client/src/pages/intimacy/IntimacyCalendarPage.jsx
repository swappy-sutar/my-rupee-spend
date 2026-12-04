import { Lock } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { MemoryCard } from '../../components/intimacy/MemoryCard';
import { RomanceHeader } from '../../components/intimacy/RomanceHeader';
import { RomanticCalendar } from '../../components/intimacy/RomanticCalendar';
import { EmptyState } from '../../components/ui/EmptyState';
import { LoadingSkeleton } from '../../components/ui/LoadingSkeleton';
import { useAuthStore } from '../../store/useAuthStore';
import { useIntimacyStore } from '../../store/useIntimacyStore';

export function IntimacyCalendarPage() {
  const userTimezone = useAuthStore((s) => s.user?.timezone || 'Asia/Kolkata');
  const {
    records,
    calendar,
    privacyPrefs,
    isLoadingCalendar,
    isLoadingRecords,
    fetchCalendar,
    fetchRecords,
  } = useIntimacyStore();

  const now = useMemo(() => new Date(), []);
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [selectedDate, setSelectedDate] = useState('');

  useEffect(() => {
    fetchCalendar({ month, year });
    fetchRecords({ month, year, limit: 100 });
  }, [month, year, fetchCalendar, fetchRecords]);

  const handleStepMonth = (delta) => {
    const d = new Date(year, month - 1 + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth() + 1);
    setSelectedDate('');
  };

  const dayRecords = useMemo(() => {
    if (!selectedDate) return records;
    return records.filter((r) => new Date(r.recordDate).toISOString().slice(0, 10) === selectedDate);
  }, [records, selectedDate]);

  const selectedCount = selectedDate
    ? dayRecords.length
    : (calendar?.days || []).reduce((sum, d) => sum + (d.count || 0), 0);

  return (
    <div className="intimacy-romance-theme rm-shell space-y-5 rounded-3xl p-4 pb-24 sm:p-6 lg:pb-10">
      <RomanceHeader
        title="Romantic Calendar"
        subtitle="Special dates marked discreetly — details stay sealed"
      />

      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <RomanticCalendar
          month={month}
          year={year}
          days={calendar?.days || []}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          onPrevMonth={() => handleStepMonth(-1)}
          onNextMonth={() => handleStepMonth(1)}
        />

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold" style={{ color: 'var(--rm-text)' }}>
              {selectedDate ? `Memories on ${selectedDate}` : 'Memories This Month'}
            </h2>
            <span
              className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
              style={{
                backgroundColor: 'rgba(244, 114, 182, 0.14)',
                color: 'var(--rm-pink)',
              }}
            >
              {selectedCount} moment{selectedCount === 1 ? '' : 's'}
            </span>
          </div>

          {isLoadingCalendar || isLoadingRecords ? (
            <LoadingSkeleton count={3} />
          ) : dayRecords.length === 0 ? (
            <EmptyState
              icon={Lock}
              title={selectedDate ? 'No memories on this date' : 'No memories for this month'}
              description="Tap any heart-marked date to filter, or add a new moment."
            />
          ) : (
            <div className="space-y-2.5">
              {dayRecords.map((record) => (
                <MemoryCard
                  key={record.id}
                  record={record}
                  timeZone={userTimezone}
                  hideDetailsInPreviews={privacyPrefs.hideDetailsInPreviews}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
