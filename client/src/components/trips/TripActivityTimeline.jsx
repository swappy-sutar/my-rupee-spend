import { Clock, MapPin, Pencil, Receipt, Trash2 } from 'lucide-react';
import { ACTIVITY_TYPE_MAP } from '../../constants/tripConstants';
import { useAuthStore } from '../../store/useAuthStore';
import { formatUtcDateTime } from '../../utils/dateUtils';
import { formatPaiseToINR } from '../../utils/formatCurrency';

export function TripActivityTimeline({ activities, onEdit, onDelete }) {
  const userTimezone = useAuthStore((state) => state.user?.timezone || 'Asia/Kolkata');

  if (!activities || activities.length === 0) {
    return (
      <div className="sw-card border-dashed px-4 py-12 text-center text-xs text-sw-muted">
        No activities recorded for this trip yet. Add visited places, food stops, petrol stops, or
        hotel stays.
      </div>
    );
  }

  return (
    <div className="relative space-y-4 pl-6 before:absolute before:bottom-2 before:left-2.5 before:top-2 before:w-0.5 before:bg-sw-border">
      {activities.map((act) => {
        const meta = ACTIVITY_TYPE_MAP[act.activityType] || ACTIVITY_TYPE_MAP.other;
        return (
          <div key={act.id} className="sw-card relative p-4">
            <span
              className="absolute -left-[22px] top-5 h-3 w-3 rounded-full border-2 border-sw-surface shadow"
              style={{ backgroundColor: meta.color }}
            />

            <div className="flex items-start justify-between gap-2">
              <div>
                <span
                  className="inline-block rounded-md px-2 py-0.5 text-[10px] font-semibold text-white"
                  style={{ backgroundColor: meta.color }}
                >
                  {meta.label}
                </span>
                <h4 className="mt-1.5 text-sm font-semibold text-sw-text">{act.name}</h4>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onEdit(act)}
                  aria-label={`Edit ${act.name}`}
                  className="rounded-lg p-1.5 text-sw-muted transition hover:bg-sw-brandSoft hover:text-sw-primary"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(act.id)}
                  aria-label={`Delete ${act.name}`}
                  className="rounded-lg p-1.5 text-sw-muted transition hover:bg-rose-500/10 hover:text-rose-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-sw-muted">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {formatUtcDateTime(act.activityAt, userTimezone)}
              </span>
              {act.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {act.location}
                </span>
              )}
              {act.expense && (
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 font-medium text-emerald-600 dark:text-emerald-300">
                  <Receipt className="h-3 w-3" />
                  {act.expense.title}: {formatPaiseToINR(act.expense.amountPaise)}
                </span>
              )}
            </div>

            {act.notes && <p className="mt-2 text-xs text-sw-muted">{act.notes}</p>}

            {act.photoUrl && (
              <a
                href={act.photoUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-block text-xs font-medium text-sw-primary underline-offset-2 hover:underline"
              >
                View activity photo
              </a>
            )}
          </div>
        );
      })}
    </div>
  );
}
