import { Calendar, Droplets, Edit3, Eye, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatYmdDisplay, getFlowLabel } from '../utils/cycleUtils';

export function CycleHistoryCard({
  record,
  isExpanded,
  onToggleExpand,
  onRequestDelete,
  isReadOnly = false,
}) {
  return (
    <div className="mc-card mc-card-hover p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Calendar className="h-4 w-4" style={{ color: 'var(--mc-rose)' }} />
            <span className="text-sm font-bold" style={{ color: 'var(--mc-text)' }}>
              {formatYmdDisplay(record.startDate)}
              {record.endDate ? ` – ${formatYmdDisplay(record.endDate)}` : ' (Ongoing)'}
            </span>
            {record.isOngoing && (
              <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-rose-500">
                Ongoing
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs" style={{ color: 'var(--mc-muted)' }}>
            <span>
              Duration: {record.durationDays ? `${record.durationDays} days` : 'Ongoing'}
            </span>
            {record.cycleLengthDays && <span>• Cycle Length: {record.cycleLengthDays} days</span>}
            {record.flow && (
              <span className="inline-flex items-center gap-1">
                • <Droplets className="h-3 w-3" style={{ color: 'var(--mc-pink)' }} />
                {getFlowLabel(record.flow)}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleExpand}
            className="inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition"
            style={{ borderColor: 'var(--mc-border)', color: 'var(--mc-text)' }}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>{isExpanded ? 'Hide' : 'Details'}</span>
          </button>
          {!isReadOnly && (
            <>
              <Link
                to={`/menstrual-tracker/log-period?edit=${record.id}`}
                className="inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition"
                style={{ borderColor: 'var(--mc-border)', color: 'var(--mc-primary)' }}
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>{record.isOngoing ? 'End / Edit' : 'Edit'}</span>
              </Link>
              <button
                type="button"
                onClick={() => onRequestDelete(record)}
                aria-label="Delete period record"
                className="inline-flex items-center justify-center rounded-xl border border-rose-500/25 bg-rose-500/10 p-1.5 text-rose-500 transition hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {isExpanded && (
        <div
          className="mt-3 rounded-xl border p-3 text-xs"
          style={{ borderColor: 'var(--mc-border)', backgroundColor: 'var(--mc-lavender)' }}
        >
          <p className="font-semibold" style={{ color: 'var(--mc-text)' }}>
            Cycle Record Details
          </p>
          <p className="mt-1" style={{ color: 'var(--mc-muted)' }}>
            Notes: {record.notes ? record.notes : 'No personal notes added.'}
          </p>
        </div>
      )}
    </div>
  );
}
