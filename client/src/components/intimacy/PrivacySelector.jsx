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
          className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition ${
            value === 'private'
              ? 'border-sw-primary bg-sw-accentSubtle/70'
              : 'border-sw-border bg-sw-bg/50 hover:border-sw-primary/40'
          }`}
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sw-surface text-sw-primary shadow-sm">
            <Lock className="h-4 w-4" />
          </span>
          <div>
            <p className="text-xs font-semibold text-sw-text">Private (Default)</p>
            <p className="mt-0.5 text-[11px] text-sw-muted">
              Only you can access this record.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onChange('shared')}
          className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition ${
            value === 'shared'
              ? 'border-sw-primary bg-sw-accentSubtle/70'
              : 'border-sw-border bg-sw-bg/50 hover:border-sw-primary/40'
          }`}
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sw-surface text-sw-primary shadow-sm">
            <Users className="h-4 w-4" />
          </span>
          <div>
            <p className="text-xs font-semibold text-sw-text">Shared with Partner</p>
            <p className="mt-0.5 text-[11px] text-sw-muted">
              Accessible to your partner only with mutual consent.
            </p>
          </div>
        </button>
      </div>

      {value === 'shared' && (!hasPartnerSelected || !hasMutualConsent) && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-600 dark:text-amber-400">
          <span>
            {!hasPartnerSelected
              ? 'Select a connected partner above before sharing this record.'
              : 'Both partners must enable shared intimate records in Privacy Settings before sharing.'}
          </span>
          {hasPartnerSelected && !hasMutualConsent && (
            <Link
              to="/intimacy/privacy"
              className="shrink-0 font-semibold underline hover:opacity-80"
            >
              Open Privacy Settings
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
