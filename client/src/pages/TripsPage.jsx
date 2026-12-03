import { Calendar, Compass, MapPin, Navigation, Plus, Receipt } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { TripFormModal } from '../components/trips/TripFormModal';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { LoadingSkeleton } from '../components/ui/LoadingSkeleton';
import { PageHeader } from '../components/ui/PageHeader';
import { SearchBar } from '../components/ui/SearchBar';
import { Select } from '../components/ui/Select';
import { TRIP_STATUSES } from '../constants/tripConstants';
import { useAuthStore } from '../store/useAuthStore';
import { useThemeStore } from '../store/useThemeStore';
import { useTripStore } from '../store/useTripStore';
import { formatUtcToTimezone } from '../utils/dateUtils';
import { formatPaiseToINR } from '../utils/formatCurrency';

export function TripsPage() {
  const userTimezone = useAuthStore((state) => state.user?.timezone || 'Asia/Kolkata');
  const resolvedTheme = useThemeStore((state) => state.resolvedTheme);
  const isDark = resolvedTheme === 'dark';
  const tickColor = isDark ? '#B5AABD' : '#777083';
  const chartFill = isDark ? '#8B5CF6' : '#6D28D9';

  const {
    trips,
    historyStats,
    filters,
    isLoading,
    error,
    setFilters,
    fetchTripsAndHistory,
  } = useTripStore();

  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    fetchTripsAndHistory();
  }, [filters, fetchTripsAndHistory]);

  const monthlyChartData = (historyStats?.monthlyStats || []).map((m) => ({
    ...m,
    rupees: Number(((m.spendingPaise || 0) / 100).toFixed(2)),
  }));

  return (
    <div className="space-y-6 pb-20 sm:pb-6">
      <PageHeader
        title="Travel History & Trips"
        subtitle="Track journeys, odometer distances, activities, and trip expenses"
        actions={
          <Button size="sm" onClick={() => setShowCreateModal(true)}>
            <Plus className="h-4 w-4" />
            <span>Create Trip</span>
          </Button>
        }
      />

      {/* Travel Dashboard Metrics */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sw-card p-4">
          <div className="flex items-center justify-between text-xs font-medium text-sw-muted">
            <span>Total Trips</span>
            <Compass className="h-4 w-4 text-sw-primary" />
          </div>
          <p className="mt-2 text-2xl font-bold text-sw-text">
            {historyStats?.totalTrips ?? 0}
          </p>
          <p className="mt-1 text-[11px] text-sw-muted">
            Last trip:{' '}
            {historyStats?.lastTripDate
              ? formatUtcToTimezone(historyStats.lastTripDate, userTimezone)
              : 'None yet'}
          </p>
        </div>

        <div className="sw-card p-4">
          <div className="flex items-center justify-between text-xs font-medium text-sw-muted">
            <span>Total Distance</span>
            <Navigation className="h-4 w-4 text-sw-primary" />
          </div>
          <p className="mt-2 text-2xl font-bold text-sw-text">
            {historyStats?.totalDistanceKm ?? 0} km
          </p>
          <p className="mt-1 text-[11px] text-sw-muted">Across all recorded trips</p>
        </div>

        <div className="sw-card p-4">
          <div className="flex items-center justify-between text-xs font-medium text-sw-muted">
            <span>Total Travel Spending</span>
            <Receipt className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-sw-text">
            {formatPaiseToINR(historyStats?.totalTravelSpendingPaise || 0)}
          </p>
          <p className="mt-1 text-[11px] text-sw-muted">Linked trip expenses</p>
        </div>

        <div className="sw-card p-4">
          <div className="flex items-center justify-between text-xs font-medium text-sw-muted">
            <span>Most Visited</span>
            <MapPin className="h-4 w-4 text-rose-500" />
          </div>
          {historyStats?.topDestinations?.length > 0 ? (
            <ul className="mt-2 space-y-1 text-xs">
              {historyStats.topDestinations.slice(0, 3).map((d) => (
                <li key={d.destination} className="flex items-center justify-between">
                  <span className="truncate font-medium text-sw-text">{d.destination}</span>
                  <span className="text-sw-muted">{d.visitCount}x</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-xs text-sw-muted">No destinations yet</p>
          )}
        </div>
      </div>

      {/* Monthly Travel Statistics Chart */}
      {monthlyChartData.length > 0 && (
        <div className="sw-card p-5">
          <h3 className="text-sm font-semibold text-sw-text">Monthly Travel Statistics</h3>
          <p className="mb-4 text-xs text-sw-muted">Monthly travel spending (INR)</p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyChartData}>
                <XAxis dataKey="monthYm" tick={{ fontSize: 11, fill: tickColor }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: tickColor }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v}`} width={58} />
                <Tooltip
                  cursor={{ fill: isDark ? 'rgba(139,92,246,0.12)' : 'rgba(109,40,217,0.08)' }}
                  contentStyle={{
                    borderRadius: '12px',
                    backgroundColor: isDark ? '#2B2338' : '#FFFFFF',
                    border: `1px solid ${isDark ? '#382D46' : '#EDE7F5'}`,
                    color: isDark ? '#F9F7FC' : '#211A2B',
                    fontSize: '12px',
                  }}
                  itemStyle={{ color: isDark ? '#F9F7FC' : '#211A2B' }}
                  formatter={(_v, _n, item) => [
                    `${formatPaiseToINR(item.payload.spendingPaise)} • ${item.payload.tripsCount} trip(s) • ${item.payload.distanceKm} km`,
                    item.payload.monthYm,
                  ]}
                />
                <Bar dataKey="rupees" fill={chartFill} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Search & Status Filter */}
      <div className="sw-card flex flex-col gap-2.5 p-4 sm:flex-row">
        <SearchBar
          value={filters.search}
          onChange={(search) => setFilters({ search })}
          placeholder="Search trips by title or destination..."
          className="flex-1"
        />
        <Select
          ariaLabel="Filter trips by status"
          value={filters.status}
          onChange={(status) => setFilters({ status })}
          className="sm:w-44"
          options={[{ value: '', label: 'All statuses' }, ...TRIP_STATUSES]}
        />
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-500">
          {error}
        </div>
      )}

      {/* Trip Listing */}
      {isLoading ? (
        <LoadingSkeleton variant="card" count={4} />
      ) : trips.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="No trips recorded"
          description="Create your first trip to track activities, distance, and travel expenses."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {trips.map((trip) => (
            <Link key={trip.id} to={`/trips/${trip.id}`} className="sw-card-hover block p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="truncate text-base font-semibold text-sw-text first-letter:uppercase">{trip.title}</h3>
                  <p className="mt-0.5 truncate text-xs text-sw-muted">
                    {trip.startLocation} &rarr; {trip.destination}
                  </p>
                </div>
                <Badge variant="purple" className="capitalize">
                  {trip.status}
                </Badge>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-sw-muted">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  {formatUtcToTimezone(trip.startDate, userTimezone)} &ndash;{' '}
                  {formatUtcToTimezone(trip.endDate, userTimezone)}
                </span>
                {trip.totalDistanceKm > 0 && <span>{trip.totalDistanceKm} km</span>}
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-sw-border pt-2.5 text-xs">
                <span className="text-sw-muted">
                  {trip.activityCount || 0} activit{trip.activityCount === 1 ? 'y' : 'ies'}
                </span>
                <span className="font-semibold text-sw-text">
                  {formatPaiseToINR(trip.expenseTotalPaise || 0)}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      <TripFormModal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} />
    </div>
  );
}
