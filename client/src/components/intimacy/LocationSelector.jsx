import { MapPin } from 'lucide-react';
import { LOCATION_OPTIONS } from '../../constants/intimacyConstants';

export function LocationSelector({
  locationType,
  locationLabel,
  onChangeType,
  onChangeLabel,
}) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {LOCATION_OPTIONS.map((opt) => {
          const active = locationType === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChangeType(active ? null : opt.value)}
              style={
                active
                  ? {
                      background:
                        'linear-gradient(135deg, rgba(219,39,119,0.22), rgba(147,51,234,0.22))',
                      borderColor: 'var(--rm-pink)',
                      color: 'var(--rm-text)',
                    }
                  : { borderColor: 'var(--rm-border)', color: 'var(--rm-muted)' }
              }
              className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition hover:opacity-90"
            >
              <MapPin className="h-3.5 w-3.5" />
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>

      <div>
        <label htmlFor="intimacy-location-label" className="mb-1 block text-xs font-medium text-sw-muted">
          Custom Location Label (optional)
        </label>
        <input
          id="intimacy-location-label"
          type="text"
          value={locationLabel || ''}
          onChange={(e) => onChangeLabel(e.target.value)}
          placeholder="e.g., Weekend getaway, Bedroom (no GPS collected)"
          maxLength={120}
          className="sw-input w-full py-2 text-sm"
        />
      </div>
    </div>
  );
}
