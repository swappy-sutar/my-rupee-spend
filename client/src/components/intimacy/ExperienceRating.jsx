import { Heart } from 'lucide-react';

const VIBE_LABELS = {
  1: 'Sweet & Quick',
  2: 'Cozy Vibes',
  3: 'Sparks Flying',
  4: 'Hot & Steamy',
  5: 'Unforgettable Night',
};

export function ExperienceRating({ value = null, onChange }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5" style={{ borderColor: 'var(--rm-border)', backgroundColor: 'rgba(244, 114, 182, 0.06)' }}>
      <div>
        <p className="text-xs font-semibold" style={{ color: 'var(--rm-text)' }}>
          How was the moment?
        </p>
        <p className="text-[11px]" style={{ color: value ? 'var(--rm-pink)' : 'var(--rm-muted)' }}>
          {value ? VIBE_LABELS[value] : 'Tap a heart to rate (optional)'}
        </p>
      </div>

      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => {
          const active = Number(value || 0) >= n;
          return (
            <button
              key={n}
              type="button"
              onClick={() => onChange(value === n ? null : n)}
              aria-label={`Rate ${n} out of 5`}
              className={`rounded-xl p-1.5 transition hover:scale-110 active:scale-95 ${
                active ? 'text-rose-500' : 'text-sw-muted/40 hover:text-rose-400'
              }`}
            >
              <Heart className={`h-5 w-5 ${active ? 'fill-current drop-shadow-sm' : ''}`} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
