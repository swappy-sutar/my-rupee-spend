import { Calendar, ChevronRight, Heart, Lock, MapPin, Sparkles, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { LOCATION_LABELS } from '../../constants/intimacyConstants';
import { formatUtcTime, formatUtcToTimezone } from '../../utils/dateUtils';

export function MemoryCard({
  record,
  timeZone = 'Asia/Kolkata',
  hideDetailsInPreviews = false,
}) {
  const isShared = record.visibility === 'shared';
  const startText = formatUtcToTimezone(record.recordDate, timeZone);
  const endText = record.endDate ? formatUtcToTimezone(record.endDate, timeZone) : null;
  const dateText = endText && endText !== startText ? `${startText} – ${endText}` : startText;
  const timeText = record.hasTime ? formatUtcTime(record.recordDate, timeZone) : null;

  const locationText = hideDetailsInPreviews
    ? null
    : record.locationLabel || (record.locationType ? LOCATION_LABELS[record.locationType] : null);

  const moodTags = !hideDetailsInPreviews && Array.isArray(record.tags) ? record.tags : [];
  const visibleMoods = moodTags.slice(0, 3);
  const extraMoodsCount = Math.max(0, moodTags.length - 3);
  const notePreview =
    !hideDetailsInPreviews && record.notes
      ? record.notes.length > 72
        ? `${record.notes.slice(0, 72)}...`
        : record.notes
      : null;

  return (
    <Link
      to={`/intimacy/records/${record.id}`}
      className="rm-card rm-card-interactive group block p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 text-sm font-semibold"
              style={{ color: 'var(--rm-text)' }}
            >
              <Calendar className="h-3.5 w-3.5" style={{ color: 'var(--rm-pink)' }} />
              <span>{dateText}</span>
            </span>
            {timeText && (
              <span className="text-xs" style={{ color: 'var(--rm-muted)' }}>
                &bull; {timeText}
              </span>
            )}
            <span
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
              style={
                isShared
                  ? {
                      backgroundColor: 'rgba(196, 181, 253, 0.16)',
                      color: 'var(--rm-lavender)',
                    }
                  : {
                      backgroundColor: 'rgba(244, 114, 182, 0.14)',
                      color: 'var(--rm-pink)',
                    }
              }
            >
              {isShared ? <Users className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
              <span>{isShared ? 'Shared' : 'Private'}</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs" style={{ color: 'var(--rm-muted)' }}>
            {visibleMoods.map((mood) => (
              <span
                key={mood}
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium"
                style={{
                  backgroundColor: 'rgba(244, 114, 182, 0.12)',
                  color: 'var(--rm-pink)',
                }}
              >
                <Sparkles className="h-2.5 w-2.5" />
                <span>#{mood}</span>
              </span>
            ))}
            {extraMoodsCount > 0 && (
              <span className="text-[11px] font-medium" style={{ color: 'var(--rm-muted)' }}>
                +{extraMoodsCount} more
              </span>
            )}
            {locationText && (
              <span className="inline-flex items-center gap-1 truncate">
                <MapPin className="h-3 w-3 shrink-0" style={{ color: 'var(--rm-rose)' }} />
                <span className="truncate">{locationText}</span>
              </span>
            )}
            {!hideDetailsInPreviews && record.experienceRating && (
              <span className="inline-flex items-center gap-0.5 text-rose-400">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Heart
                    key={n}
                    className={`h-3 w-3 ${
                      n <= record.experienceRating ? 'fill-current' : 'opacity-25'
                    }`}
                  />
                ))}
              </span>
            )}
            {hideDetailsInPreviews && (
              <span className="italic opacity-80">
                Details sealed &bull; Tap to unlock memory
              </span>
            )}
          </div>

          {notePreview && (
            <p className="truncate text-xs italic" style={{ color: 'var(--rm-muted)' }}>
              &ldquo;{notePreview}&rdquo;
            </p>
          )}
        </div>

        <span
          className="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold transition group-hover:translate-x-0.5"
          style={{ color: 'var(--rm-pink)' }}
        >
          <span className="hidden sm:inline">Open</span>
          <ChevronRight className="h-4 w-4" />
        </span>
      </div>
    </Link>
  );
}
