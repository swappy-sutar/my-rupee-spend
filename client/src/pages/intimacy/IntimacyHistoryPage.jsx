import { Calendar as CalendarIcon, List, Lock, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { MemoryCard } from '../../components/intimacy/MemoryCard';
import { RecordTimeline } from '../../components/intimacy/RecordTimeline';
import { RomanceHeader } from '../../components/intimacy/RomanceHeader';
import { RomanticCalendar } from '../../components/intimacy/RomanticCalendar';
import { EmptyState } from '../../components/ui/EmptyState';
import { LoadingSkeleton } from '../../components/ui/LoadingSkeleton';
import { SearchBar } from '../../components/ui/SearchBar';
import { Select } from '../../components/ui/Select';
import { LOCATION_OPTIONS, PROTECTION_OPTIONS } from '../../constants/intimacyConstants';
import { useAuthStore } from '../../store/useAuthStore';
import { useIntimacyStore } from '../../store/useIntimacyStore';

const MONTH_OPTIONS = [
  { value: '', label: 'All Months' },
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' },
];

export function IntimacyHistoryPage() {
  const userTimezone = useAuthStore((s) => s.user?.timezone || 'Asia/Kolkata');
  const [showFilters, setShowFilters] = useState(false);
  const {
    records,
    calendar,
    privacyPrefs,
    isLoadingRecords,
    fetchRecords,
    fetchCalendar,
  } = useIntimacyStore();

  const now = useMemo(() => new Date(), []);
  const [viewMode, setViewMode] = useState('list');
  const [search, setSearch] = useState('');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
  const [locationType, setLocationType] = useState('');
  const [protectionMethod, setProtectionMethod] = useState('');
  const [visibility, setVisibility] = useState('');

  const [calMonth, setCalMonth] = useState(now.getMonth() + 1);
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [selectedDate, setSelectedDate] = useState('');

  const yearOptions = useMemo(() => {
    const cy = now.getFullYear();
    return [
      { value: '', label: 'All Years' },
      { value: cy, label: String(cy) },
      { value: cy - 1, label: String(cy - 1) },
      { value: cy - 2, label: String(cy - 2) },
    ];
  }, [now]);

  useEffect(() => {
    fetchRecords({
      limit: 100,
      search,
      month: month || undefined,
      year: year || undefined,
      locationType: locationType || undefined,
      protectionMethod: protectionMethod || undefined,
      visibility: visibility || undefined,
    });
  }, [fetchRecords, search, month, year, locationType, protectionMethod, visibility]);

  useEffect(() => {
    if (viewMode === 'calendar') {
      fetchCalendar({ month: calMonth, year: calYear });
    }
  }, [viewMode, calMonth, calYear, fetchCalendar]);

  const calendarFilteredRecords = useMemo(() => {
    if (!selectedDate) return records;
    return records.filter((r) => new Date(r.recordDate).toISOString().slice(0, 10) === selectedDate);
  }, [records, selectedDate]);

  const resetFilters = () => {
    setSearch('');
    setMonth('');
    setYear('');
    setLocationType('');
    setProtectionMethod('');
    setVisibility('');
    setSelectedDate('');
  };

  return (
    <div className="intimacy-romance-theme rm-shell space-y-5 rounded-3xl p-4 pb-24 sm:p-6 lg:pb-10">
      <RomanceHeader
        title="Memory History"
        subtitle="Browse your timeline or revisit special dates"
      />

      {/* Search + Filter Toggle */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search moods, location, notes..."
            className="flex-1"
          />

          <button
            type="button"
            onClick={() => setShowFilters((prev) => !prev)}
            aria-label="Toggle filters"
            aria-expanded={showFilters}
            className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition ${
              showFilters || [month, year, locationType, protectionMethod, visibility].some(Boolean)
                ? 'border-pink-500/60 bg-pink-500/15 text-pink-300'
                : 'border-sw-border bg-sw-surface text-sw-muted hover:text-sw-text'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Filters</span>
            {[month, year, locationType, protectionMethod, visibility].filter(Boolean).length >
              0 && (
              <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-pink-500 px-1 text-[10px] font-bold text-white">
                {[month, year, locationType, protectionMethod, visibility].filter(Boolean).length}
              </span>
            )}
          </button>
        </div>

        {showFilters && (
          <div className="rm-card space-y-3 p-3.5 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                className="inline-flex rounded-xl border p-1"
                style={{ borderColor: 'var(--rm-border)' }}
              >
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  style={
                    viewMode === 'list'
                      ? {
                          background: 'linear-gradient(135deg, #701D43 0%, #DB2777 100%)',
                          color: '#ffffff',
                        }
                      : { color: 'var(--rm-muted)' }
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition"
                >
                  <List className="h-3.5 w-3.5" />
                  <span>List</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('calendar')}
                  style={
                    viewMode === 'calendar'
                      ? {
                          background: 'linear-gradient(135deg, #701D43 0%, #DB2777 100%)',
                          color: '#ffffff',
                        }
                      : { color: 'var(--rm-muted)' }
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition"
                >
                  <CalendarIcon className="h-3.5 w-3.5" />
                  <span>Calendar</span>
                </button>
              </div>

              {(search || month || year || locationType || protectionMethod || visibility) && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 text-xs font-semibold hover:underline"
                  style={{ color: 'var(--rm-pink)' }}
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset filters</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
              <Select
                ariaLabel="Filter by month"
                romance
                value={month}
                onChange={setMonth}
                options={MONTH_OPTIONS}
                buttonClassName="py-1.5 text-xs"
              />
              <Select
                ariaLabel="Filter by year"
                romance
                value={year}
                onChange={setYear}
                options={yearOptions}
                buttonClassName="py-1.5 text-xs"
              />
              <Select
                ariaLabel="Filter by location"
                romance
                value={locationType}
                onChange={setLocationType}
                options={[{ value: '', label: 'All Locations' }, ...LOCATION_OPTIONS]}
                buttonClassName="py-1.5 text-xs"
              />
              <Select
                ariaLabel="Filter by protection"
                romance
                value={protectionMethod}
                onChange={setProtectionMethod}
                options={[{ value: '', label: 'All Protection' }, ...PROTECTION_OPTIONS]}
                buttonClassName="py-1.5 text-xs"
              />
              <Select
                ariaLabel="Filter by visibility"
                romance
                value={visibility}
                onChange={setVisibility}
                options={[
                  { value: '', label: 'All Visibility' },
                  { value: 'private', label: 'Private Only' },
                  { value: 'shared', label: 'Shared Only' },
                ]}
                buttonClassName="py-1.5 text-xs"
              />
            </div>
          </div>
        )}
      </div>

      {viewMode === 'calendar' ? (
        <div className="space-y-4">
          <RomanticCalendar
            month={calMonth}
            year={calYear}
            days={calendar?.days || []}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onPrevMonth={() => {
              const d = new Date(calYear, calMonth - 2, 1);
              setCalYear(d.getFullYear());
              setCalMonth(d.getMonth() + 1);
              setSelectedDate('');
            }}
            onNextMonth={() => {
              const d = new Date(calYear, calMonth, 1);
              setCalYear(d.getFullYear());
              setCalMonth(d.getMonth() + 1);
              setSelectedDate('');
            }}
          />
          {calendarFilteredRecords.length === 0 ? (
            <EmptyState
              icon={Lock}
              title="No matching memories"
              description="Try picking another date or clearing your filters."
            />
          ) : (
            <div className="space-y-2">
              {calendarFilteredRecords.map((r) => (
                <MemoryCard
                  key={r.id}
                  record={r}
                  timeZone={userTimezone}
                  hideDetailsInPreviews={privacyPrefs.hideDetailsInPreviews}
                />
              ))}
            </div>
          )}
        </div>
      ) : isLoadingRecords ? (
        <LoadingSkeleton count={4} />
      ) : records.length === 0 ? (
        <EmptyState
          icon={Lock}
          title="No memories found"
          description="No journal entries match your current filters."
        />
      ) : (
        <RecordTimeline
          records={records}
          timeZone={userTimezone}
          hideDetailsInPreviews={privacyPrefs.hideDetailsInPreviews}
        />
      )}
    </div>
  );
}
