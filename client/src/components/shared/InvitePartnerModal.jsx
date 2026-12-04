import {
  Check,
  Clock,
  Copy,
  Mail,
  RefreshCw,
  Share2,
  ShieldX,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useSharedTripStore } from '../../store/useSharedTripStore';
import { BottomSheet } from '../ui/BottomSheet';
import { Button } from '../ui/Button';

function formatCountdown(expiresAt) {
  if (!expiresAt) return '00:00';
  const diffMs = Math.max(0, new Date(expiresAt).getTime() - Date.now());
  const totalSeconds = Math.floor(diffMs / 1000);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function InvitePartnerModal({
  isOpen,
  tripId,
  tripTitle = '',
  initialInvitation = null,
  onClose,
}) {
  const createInvitationCode = useSharedTripStore((state) => state.createInvitationCode);
  const revokeInvitation = useSharedTripStore((state) => state.revokeInvitation);
  const invitePartner = useSharedTripStore((state) => state.invitePartner);

  const [invitation, setInvitation] = useState(initialInvitation);
  const [countdown, setCountdown] = useState(() =>
    formatCountdown(initialInvitation?.expiresAt)
  );
  const [generating, setGenerating] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const [showEmailForm, setShowEmailForm] = useState(false);
  const [email, setEmail] = useState('');
  const [emailLoading, setEmailLoading] = useState(false);

  const handleGenerate = useCallback(async () => {
    if (!tripId) return;
    setFeedback(null);
    setGenerating(true);
    try {
      const data = await createInvitationCode(tripId, { codeLength: 6, expiresInMinutes: 10 });
      setInvitation(data);
      setCountdown(formatCountdown(data.expiresAt));
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Unable to generate invitation code' });
    } finally {
      setGenerating(false);
    }
  }, [tripId, createInvitationCode]);

  useEffect(() => {
    if (!isOpen) return;
    setFeedback(null);
    if (initialInvitation?.code) {
      setInvitation(initialInvitation);
      setCountdown(formatCountdown(initialInvitation.expiresAt));
    } else if (tripId && !invitation?.code) {
      handleGenerate();
    }
  }, [isOpen, tripId, initialInvitation, invitation?.code, handleGenerate]);

  useEffect(() => {
    if (!isOpen || !invitation?.expiresAt || invitation?.status !== 'ACTIVE') return undefined;
    const tick = () => setCountdown(formatCountdown(invitation.expiresAt));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, invitation?.expiresAt, invitation?.status]);

  const isExpired =
    Boolean(invitation?.expiresAt) &&
    new Date(invitation.expiresAt).getTime() <= Date.now();
  const isRevoked = invitation?.status === 'REVOKED';
  const isUsable = Boolean(invitation?.code) && invitation?.status === 'ACTIVE' && !isExpired;

  const handleCopy = async () => {
    if (!invitation?.code) return;
    await navigator.clipboard?.writeText(invitation.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    if (!invitation?.code) return;
    const shareText = `Join my shared trip "${tripTitle || 'Shared Trip'}" on my₹spend using invitation code: ${invitation.code} (valid for 10 minutes).`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Join ${tripTitle || 'Shared Trip'} on my₹spend`,
          text: shareText,
        });
        return;
      } catch {
        // Fallback to clipboard if user cancels or share fails
      }
    }
    await navigator.clipboard?.writeText(shareText);
    setCopied(true);
    setFeedback({ type: 'success', text: 'Invitation message copied to clipboard.' });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRevoke = async () => {
    if (!tripId || !invitation?.id) return;
    setFeedback(null);
    setRevoking(true);
    try {
      const updated = await revokeInvitation(tripId, invitation.id);
      setInvitation((prev) => ({ ...prev, status: updated.status, code: '' }));
      setFeedback({ type: 'success', text: 'Invitation code revoked. Generate a new code anytime.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Unable to revoke invitation' });
    } finally {
      setRevoking(false);
    }
  };

  const handleEmailInvite = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setFeedback(null);
    setEmailLoading(true);
    try {
      const res = await invitePartner(tripId, { email: email.trim(), generateLink: false });
      setFeedback({
        type: 'success',
        text: `Invitation sent to ${res.invitedMember?.email || email.trim()}.`,
      });
      setEmail('');
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Unable to send email invitation' });
    } finally {
      setEmailLoading(false);
    }
  };

  const digits = (invitation?.code || '------').split('');

  return (
    <BottomSheet
      isOpen={isOpen}
      title="Invite Your Partner"
      subtitle={tripTitle ? `Trip: ${tripTitle}` : undefined}
      onClose={onClose}
      maxWidth="sm:max-w-md"
    >
      {feedback && (
        <div
          className={`mb-4 rounded-xl border px-3.5 py-2.5 text-xs ${
            feedback.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-500'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="rounded-2xl border border-sw-border bg-sw-brandSoft p-4 text-center">
        <p className="text-xs font-medium text-sw-muted">
          Share this 6-digit code with your partner
        </p>

        <div className="my-4 flex items-center justify-center gap-2">
          {digits.map((digit, idx) => (
            <span
              key={idx}
              className={`flex h-12 w-10 items-center justify-center rounded-xl border text-xl font-bold tracking-wider tabular-nums shadow-sm sm:h-13 sm:w-11 ${
                isUsable
                  ? 'border-violet-400/50 bg-sw-surface text-sw-text'
                  : 'border-sw-border bg-sw-surface/60 text-sw-muted line-through'
              }`}
            >
              {digit}
            </span>
          ))}
        </div>

        <div className="mb-4 flex items-center justify-center gap-1.5 text-xs">
          <Clock className="h-3.5 w-3.5 text-sw-primary" />
          {isRevoked ? (
            <span className="font-medium text-rose-500">Invitation revoked</span>
          ) : isExpired ? (
            <span className="font-medium text-amber-500">Code expired</span>
          ) : (
            <span className="font-medium text-sw-muted">
              Valid for <strong className="font-mono text-sw-text">{countdown}</strong>
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleCopy}
            disabled={!isUsable}
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-500" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>{copied ? 'Copied' : 'Copy Code'}</span>
          </Button>

          <Button type="button" size="sm" onClick={handleShare} disabled={!isUsable}>
            <Share2 className="h-3.5 w-3.5" />
            <span>Share Code</span>
          </Button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={handleGenerate}
          isLoading={generating}
          className="flex-1"
        >
          {!generating && <RefreshCw className="h-3.5 w-3.5" />}
          <span>Regenerate Code</span>
        </Button>

        {isUsable && invitation?.id && (
          <Button
            type="button"
            variant="danger"
            size="sm"
            onClick={handleRevoke}
            isLoading={revoking}
            className="flex-1"
          >
            {!revoking && <ShieldX className="h-3.5 w-3.5" />}
            <span>Revoke</span>
          </Button>
        )}
      </div>

      <div className="mt-4 border-t border-sw-border pt-3">
        <button
          type="button"
          onClick={() => setShowEmailForm((prev) => !prev)}
          className="text-xs font-medium text-sw-primary hover:underline"
        >
          {showEmailForm ? 'Hide email invite' : 'Or invite by registered email (optional)'}
        </button>

        {showEmailForm && (
          <form onSubmit={handleEmailInvite} className="mt-3 flex gap-2">
            <div className="relative flex-1">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sw-muted" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="partner@example.com"
                className="sw-input pl-9 text-xs"
              />
            </div>
            <Button type="submit" size="sm" isLoading={emailLoading}>
              Send
            </Button>
          </form>
        )}
      </div>
    </BottomSheet>
  );
}
