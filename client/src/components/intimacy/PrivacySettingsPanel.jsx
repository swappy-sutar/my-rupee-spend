import { Download, EyeOff, Lock, ShieldAlert, Trash2, Users } from 'lucide-react';

export function PrivacySettingsPanel({
  partners = [],
  privacyPrefs,
  onUpdatePrefs,
  onToggleConsent,
  onExportRecords,
  onRequestDeleteAll,
  isUpdatingConsent = false,
}) {
  return (
    <div className="space-y-4">
      {/* Default & Local Privacy Controls */}
      <section className="rm-card space-y-4 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold" style={{ color: 'var(--rm-text)' }}>
              Your Memories, Your Privacy
            </h2>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--rm-muted)' }}>
              <strong>PRIVATE</strong>: Only you can view and edit. <strong>SHARED</strong>: Only
              your explicitly authorized partner can view records you choose to share.
            </p>
          </div>
          <span
            className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold"
            style={{
              backgroundColor: 'rgba(244, 114, 182, 0.14)',
              color: 'var(--rm-pink)',
            }}
          >
            <Lock className="h-3 w-3" />
            <span>Private Default</span>
          </span>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            role="switch"
            aria-checked={privacyPrefs.hideDetailsInPreviews}
            onClick={() =>
              onUpdatePrefs({ hideDetailsInPreviews: !privacyPrefs.hideDetailsInPreviews })
            }
            style={{ borderColor: 'var(--rm-border)' }}
            className="flex w-full items-center justify-between gap-3 rounded-2xl border bg-black/10 px-3.5 py-3 text-left transition hover:border-pink-400/40"
          >
            <div className="flex items-start gap-2.5">
              <EyeOff className="mt-0.5 h-4 w-4 shrink-0 text-pink-400" />
              <div>
                <p className="text-xs font-semibold" style={{ color: 'var(--rm-text)' }}>
                  Seal details in previews
                </p>
                <p className="text-[11px]" style={{ color: 'var(--rm-muted)' }}>
                  Hides location, mood tags, and notes on cards until you open a memory.
                </p>
              </div>
            </div>
            <span
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition ${
                privacyPrefs.hideDetailsInPreviews ? 'bg-pink-500' : 'bg-sw-border'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                  privacyPrefs.hideDetailsInPreviews ? 'translate-x-4' : 'translate-x-0.5'
                }`}
              />
            </span>
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={privacyPrefs.lockSensitiveRecords}
            onClick={() =>
              onUpdatePrefs({ lockSensitiveRecords: !privacyPrefs.lockSensitiveRecords })
            }
            style={{ borderColor: 'var(--rm-border)' }}
            className="flex w-full items-center justify-between gap-3 rounded-2xl border bg-black/10 px-3.5 py-3 text-left transition hover:border-pink-400/40"
          >
            <div className="flex items-start gap-2.5">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-pink-400" />
              <div>
                <p className="text-xs font-semibold" style={{ color: 'var(--rm-text)' }}>
                  Lock sensitive details on open
                </p>
                <p className="text-[11px]" style={{ color: 'var(--rm-muted)' }}>
                  Requires an explicit tap to reveal notes and location inside Record Details.
                </p>
              </div>
            </div>
            <span
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition ${
                privacyPrefs.lockSensitiveRecords ? 'bg-pink-500' : 'bg-sw-border'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                  privacyPrefs.lockSensitiveRecords ? 'translate-x-4' : 'translate-x-0.5'
                }`}
              />
            </span>
          </button>
        </div>
      </section>

      {/* Partner Sharing Consent */}
      <section className="rm-card space-y-3 p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-pink-400" />
          <h2 className="text-sm font-semibold" style={{ color: 'var(--rm-text)' }}>
            Partner Sharing &amp; Mutual Consent
          </h2>
        </div>
        <p className="text-xs" style={{ color: 'var(--rm-muted)' }}>
          Connecting a partner account in my₹spend never grants automatic access. Both partners must
          explicitly opt in below, and revoking consent immediately ends partner access.
        </p>

        {partners.length === 0 ? (
          <div
            className="rounded-2xl border border-dashed p-4 text-center text-xs"
            style={{ borderColor: 'var(--rm-border)', color: 'var(--rm-muted)' }}
          >
            No active partner connections found. Your memories remain strictly private.
          </div>
        ) : (
          <div className="space-y-2.5">
            {partners.map((p) => (
              <div
                key={p.partnerId}
                style={{ borderColor: 'var(--rm-border)' }}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-black/10 p-3.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold" style={{ color: 'var(--rm-text)' }}>
                    {p.name}
                  </p>
                  <p className="truncate text-[11px]" style={{ color: 'var(--rm-muted)' }}>
                    {p.email}
                  </p>
                  <p className="mt-1 text-[11px] font-medium">
                    {p.mutualConsentActive ? (
                      <span className="text-emerald-400">Mutual consent active</span>
                    ) : p.myConsentEnabled ? (
                      <span className="text-amber-400">Waiting for partner consent</span>
                    ) : (
                      <span style={{ color: 'var(--rm-muted)' }}>Sharing disabled</span>
                    )}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isUpdatingConsent}
                  onClick={() => onToggleConsent(p.partnerId, !p.myConsentEnabled)}
                  className={
                    p.myConsentEnabled
                      ? 'rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-400 transition hover:bg-rose-500/20'
                      : 'rm-cta px-3.5 py-1.5 text-xs'
                  }
                >
                  {p.myConsentEnabled ? 'Revoke Consent' : 'Enable Sharing'}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Data Ownership */}
      <section className="rm-card space-y-3 p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-pink-400" />
          <h2 className="text-sm font-semibold" style={{ color: 'var(--rm-text)' }}>
            Data Ownership
          </h2>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onExportRecords}
            className="sw-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
          >
            <Download className="h-3.5 w-3.5 text-pink-400" />
            <span>Export Personal Records</span>
          </button>

          <button
            type="button"
            onClick={onRequestDeleteAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-400 transition hover:bg-rose-500/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete All Personal Records</span>
          </button>
        </div>
      </section>
    </div>
  );
}
