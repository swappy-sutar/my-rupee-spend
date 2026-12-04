import { Lock, Users } from 'lucide-react';
import { Link } from 'react-router-dom';

export function PrivacySelector({
  value = 'private',
  onChange,
  hasMutualConsent = false,
  hasPartnerSelected = false,
}) {
  return (
    <div className="space-y-2.5">
      <div className="grid gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => onChange('private')}
          style={
            value === 'private'
              ? {
                  background:
                    'linear-gradient(135deg, rgba(219,39,119,0.2), rgba(147,51,234,0.18))',
                  borderColor: 'var(--rm-pink)',
                }
              : { borderColor: 'var(--rm-border)' }
          }
          className="flex items-start gap-3 rounded-2xl border bg-black/10 p-3.5 text-left transition hover:border-pink-400/50"
        >
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
            style={{
              backgroundColor: 'rgba(244, 114, 182, 0.14)',
              color: 'var(--rm-pink)',
            }}
          >
            <Lock className="h-4 w-4" />
          </span>
          <div>
            <p className="text-xs font-semibold" style={{ color: 'var(--rm-text)' }}>
              Private (Default)
            </p>
            <p className="mt-0.5 text-[11px]" style={{ color: 'var(--rm-muted)' }}>
              Only you can access this moment.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onChange('shared')}
          style={
            value === 'shared'
              ? {
                  background:
                    'linear-gradient(135deg, rgba(219,39,119,0.2), rgba(147,51,234,0.18))',
                  borderColor: 'var(--rm-pink)',
                }
              : { borderColor: 'var(--rm-border)' }
          }
          className="flex items-start gap-3 rounded-2xl border bg-black/10 p-3.5 text-left transition hover:border-pink-400/50"
        >
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
            style={{
              backgroundColor: 'rgba(196, 181, 253, 0.14)',
              color: 'var(--rm-lavender)',
            }}
          >
            <Users className="h-4 w-4" />
          </span>
          <div>
            <p className="text-xs font-semibold" style={{ color: 'var(--rm-text)' }}>
              Share with Partner
            </p>
            <p className="mt-0.5 text-[11px]" style={{ color: 'var(--rm-muted)' }}>
              Visible to your consenting partner only.
            </p>
          </div>
        </button>
      </div>

      {value === 'shared' && (!hasPartnerSelected || !hasMutualConsent) && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-500 dark:text-amber-300">
          <span>
            {!hasPartnerSelected
              ? 'Select a connected partner above before sharing this moment.'
              : 'Both partners must enable shared intimate records in Privacy Settings before sharing.'}
          </span>
          {hasPartnerSelected && !hasMutualConsent && (
            <Link to="/intimacy/privacy" className="shrink-0 font-semibold underline hover:opacity-80">
              Open Privacy Settings
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
