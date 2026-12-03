import { Calendar, Plane } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatUtcToTimezone } from '../../utils/dateUtils';
import { formatPaiseToINR } from '../../utils/formatCurrency';

export function TripCard({ trip, timeZone = 'Asia/Kolkata' }) {
  return (
    <Link
      to={`/trips/${trip.id}`}
      className="sw-card sw-card-hover flex items-center justify-between gap-3 p-3.5"
    >
      <div className="flex items-center gap-3 min-w-0">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sw-accentSubtle text-sw-primary">
          <Plane className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-sw-text first-letter:uppercase">{trip.title}</p>
          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-sw-muted">
            <Calendar className="h-3 w-3 shrink-0" />
            <span className="truncate">
              {formatUtcToTimezone(trip.startDate, timeZone)} &ndash;{' '}
              {formatUtcToTimezone(trip.endDate, timeZone)}
            </span>
          </p>
        </div>
      </div>

      <div className="text-right shrink-0">
        <p className="text-sm font-bold text-sw-text">
          {formatPaiseToINR(trip.expenseTotalPaise || 0)}
        </p>
        <p className="text-[11px] text-sw-muted">
          {trip.activityCount || 0} activit{trip.activityCount === 1 ? 'y' : 'ies'}
        </p>
      </div>
    </Link>
  );
}
