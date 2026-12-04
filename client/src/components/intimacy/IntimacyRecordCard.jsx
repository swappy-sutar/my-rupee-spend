import { Calendar, ChevronRight, Lock, MapPin, ShieldCheck, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { LOCATION_LABELS, PROTECTION_LABELS } from '../../constants/intimacyConstants';
import { formatUtcTime, formatUtcToTimezone } from '../../utils/dateUtils';
import { Badge } from '../ui/Badge';

export function IntimacyRecordCard({
  record,
  timeZone = 'Asia/Kolkata',
  hideDetailsInPreviews = false,
}) {
  const isShared = record.visibility === 'shared';
  const dateText = formatUtcToTimezone(record.recordDate, timeZone);
  const timeText = record.hasTime ? formatUtcTime(record.recordDate, timeZone) : null;

  const locationText = hideDetailsInPreviews
    ? null
    : record.locationLabel || (record.locationType ? LOCATION_LABELS[record.locationType] : null);

  const protectionLabel = hideDetailsInPreviews
    ? null
    : record.protectionMethods?.length > 0
    ? record.protectionMethods.map((m) => PROTECTION_LABELS[m] || m).join(', ')
    : null;

  return (
    <Link
      to={`/intimacy/records/${record.id}`}
      className="sw-card group block p-4 transition hover:border-sw-primary/40"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-sw-text">
              <Calendar className="h-3.5 w-3.5 text-sw-primary" />
              <span>{dateText}</span>
            </span>
            {timeText && <span className="text-xs text-sw-muted">&bull; {timeText}</span>}
            <Badge variant={isShared ? 'purple' : 'default'}>
              <span className="inline-flex items-center gap-1">
                {isShared ? <Users className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                <span>{isShared ? 'Shared' : 'Private'}</span>
              </span>
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-sw-muted">
            {record.roundsCount && !hideDetailsInPreviews && (
              <span>
                {record.roundsCount} round{record.roundsCount === 1 ? '' : 's'}
              </span>
            )}
            {locationText && (
              <span className="inline-flex items-center gap-1 truncate">
                <MapPin className="h-3 w-3 shrink-0 text-sw-primary" />
                <span className="truncate">{locationText}</span>
              </span>
            )}
            {protectionLabel && (
              <span className="inline-flex items-center gap-1 truncate">
                <ShieldCheck className="h-3 w-3 shrink-0 text-emerald-500" />
                <span className="truncate">{protectionLabel}</span>
              </span>
            )}
            {hideDetailsInPreviews && (
              <span className="italic text-sw-muted/80">
                Details hidden in preview &bull; Tap to open
              </span>
            )}
          </div>
        </div>

        <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold text-sw-primary transition group-hover:translate-x-0.5">
          <span className="hidden sm:inline">View Details</span>
          <ChevronRight className="h-4 w-4" />
        </span>
      </div>
    </Link>
  );
}
