import { Check, Copy, Link2, Mail } from 'lucide-react';
import { useState } from 'react';
import { useSharedTripStore } from '../../store/useSharedTripStore';
import { BottomSheet } from '../ui/BottomSheet';
import { Button } from '../ui/Button';

export function InvitePartnerModal({ isOpen, tripId, onClose }) {
  const invitePartner = useSharedTripStore((state) => state.invitePartner);
  const [email, setEmail] = useState('');
  const [inviteToken, setInviteToken] = useState('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const handleInvite = async (e) => {
    e.preventDefault();
    setFeedback(null);
    setLoading(true);
    try {
      const res = await invitePartner(tripId, {
        email: email.trim() || undefined,
        generateLink: true,
      });
      if (res.inviteToken) {
        setInviteToken(res.inviteToken);
      }
      setFeedback({
        type: 'success',
        text: res.invitedMember
          ? `Invitation sent to ${res.invitedMember.email} and secure link generated.`
          : 'Secure invite link generated.',
      });
      setEmail('');
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Unable to send invitation' });
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!inviteToken) return;
    await navigator.clipboard?.writeText(inviteToken);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <BottomSheet isOpen={isOpen} title="Invite Partner" onClose={onClose} maxWidth="sm:max-w-md">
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

      <form onSubmit={handleInvite} className="space-y-4">
        <div>
          <label htmlFor="partner-email" className="mb-1.5 block text-sm font-medium text-sw-text">
            Partner&apos;s registered email (optional if generating link)
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-sw-muted" />
            <input
              id="partner-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="partner@example.com"
              className="sw-input pl-10"
            />
          </div>
        </div>

        <Button type="submit" isLoading={loading} className="w-full">
          {!loading && <Link2 className="h-4 w-4" />}
          <span>{email.trim() ? 'Send Invite & Generate Link' : 'Generate Secure Invite Token'}</span>
        </Button>
      </form>

      {inviteToken && (
        <div className="mt-4 rounded-xl border border-sw-border bg-sw-brandSoft p-3">
          <p className="text-[11px] font-medium text-sw-muted">
            Share this secure invite token with your partner (valid 7 days):
          </p>
          <div className="mt-1.5 flex items-center gap-2">
            <code className="flex-1 truncate rounded border border-sw-border bg-sw-surface px-2.5 py-1.5 text-xs text-sw-text">
              {inviteToken}
            </code>
            <Button variant="secondary" size="sm" onClick={handleCopy}>
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </Button>
          </div>
        </div>
      )}
    </BottomSheet>
  );
}
