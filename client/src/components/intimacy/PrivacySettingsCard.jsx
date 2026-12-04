import { Download, EyeOff, Lock, ShieldAlert, Trash2, Users } from 'lucide-react';

export function PrivacySettingsCard({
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
      <section className="sw-card space-y-4 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-sw-text">Default Privacy Controls</h2>
            <p className="mt-0.5 text-xs text-sw-muted">
              All new records default to Private. Connecting a partner account never grants automatic
              access to your intimate records.
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-sw-accentSubtle px-2.5 py-1 text-[11px] font-semibold text-sw-primary">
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
            className="flex w-full items-center justify-between gap-3 rounded-2xl border border-sw-border bg-sw-bg/50 px-3.5 py-3 text-left transition hover:border-sw-primary/40"
          >
            <div className="flex items-start gap-2.5">
              <EyeOff className="mt-0.5 h-4 w-4 shrink-0 text-sw-primary" />
              <div>
                <p className="text-xs font-semibold text-sw-text">Hide sensitive details in previews</p>
                <p className="text-[11px] text-sw-muted">
                  Masks location, rounds, and protection on cards until you open a record.
                </p>
              </div>
            </div>
            <span
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition ${
                privacyPrefs.hideDetailsInPreviews ? 'bg-sw-primary' : 'bg-sw-border'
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
            className="flex w-full items-center justify-between gap-3 rounded-2xl border border-sw-border bg-sw-bg/50 px-3.5 py-3 text-left transition hover:border-sw-primary/40"
          >
            <div className="flex items-start gap-2.5">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-sw-primary" />
              <div>
                <p className="text-xs font-semibold text-sw-text">Lock sensitive details on open</p>
                <p className="text-[11px] text-sw-muted">
                  Requires an explicit tap to reveal notes and location inside Record Details.
                </p>
              </div>
            </div>
            <span
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition ${
                privacyPrefs.lockSensitiveRecords ? 'bg-sw-primary' : 'bg-sw-border'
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
      <section className="sw-card space-y-3 p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-sw-primary" />
          <h2 className="text-sm font-semibold text-sw-text">Partner Sharing &amp; Mutual Consent</h2>
        </div>
        <p className="text-xs text-sw-muted">
          Both you and your connected partner must explicitly enable sharing here before any shared
          record can be viewed. Revoking consent immediately stops partner access.
        </p>

        {partners.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-sw-border p-4 text-center text-xs text-sw-muted">
            No active partner connections found. Your records remain strictly private.
          </div>
        ) : (
          <div className="space-y-2.5">
            {partners.map((p) => (
              <div
                key={p.partnerId}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sw-border bg-sw-bg/50 p-3.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-sw-text">{p.name}</p>
                  <p className="truncate text-[11px] text-sw-muted">{p.email}</p>
                  <p className="mt-1 text-[11px] font-medium">
                    {p.mutualConsentActive ? (
                      <span className="text-emerald-500">Mutual consent active</span>
                    ) : p.myConsentEnabled ? (
                      <span className="text-amber-500">Waiting for partner consent</span>
                    ) : (
                      <span className="text-sw-muted">Sharing disabled</span>
                    )}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isUpdatingConsent}
                  onClick={() => onToggleConsent(p.partnerId, !p.myConsentEnabled)}
                  className={
                    p.myConsentEnabled
                      ? 'rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-500 transition hover:bg-rose-500/20'
                      : 'sw-btn-primary px-3 py-1.5 text-xs'
                  }
                >
                  {p.myConsentEnabled ? 'Revoke Consent' : 'Enable Sharing'}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Data Ownership: Export & Delete */}
      <section className="sw-card space-y-3 p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-sw-primary" />
          <h2 className="text-sm font-semibold text-sw-text">Data Ownership</h2>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onExportRecords}
            className="sw-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
          >
            <Download className="h-3.5 w-3.5 text-sw-primary" />
            <span>Export Personal Records</span>
          </button>

          <button
            type="button"
            onClick={onRequestDeleteAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-500 transition hover:bg-rose-500/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete All Personal Records</span>
          </button>
        </div>
      </section>
    </div>
  );
}
