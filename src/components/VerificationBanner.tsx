import { useEffect, useState } from 'react';
import { CheckCircle2, Mail, RefreshCw, X } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';

export function VerificationBanner() {
  const {
    authReady,
    isSignedIn,
    accountUser,
    firebaseUser,
    resendVerificationEmail,
    refreshEmailVerification,
  } = useMarketplace();

  const [dismissed, setDismissed] = useState(false);
  const [sending, setSending] = useState(false);
  const [checking, setChecking] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((prev) => Math.max(0, prev - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  useEffect(() => {
    // Reset dismiss state if signed-in user changes
    setDismissed(false);
  }, [accountUser?.uid]);

  if (!authReady || !isSignedIn || !accountUser || !firebaseUser) return null;
  if (firebaseUser.emailVerified || accountUser.emailVerified) return null;
  if (dismissed) return null;

  const handleResend = async () => {
    if (cooldown > 0 || sending) return;
    setSending(true);
    try {
      const res = await resendVerificationEmail();
      if (res.ok) {
        setCooldown(60);
      }
    } finally {
      setSending(false);
    }
  };

  const handleCheck = async () => {
    if (checking) return;
    setChecking(true);
    try {
      await refreshEmailVerification();
    } finally {
      setChecking(false);
    }
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-amber-50 border-b border-amber-200 text-amber-950"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-start sm:items-center gap-2.5 min-w-0 pr-6 sm:pr-0">
          <Mail className="w-4 h-4 text-amber-700 shrink-0 mt-0.5 sm:mt-0" />
          <p className="text-xs leading-relaxed">
            <span className="font-semibold">Verify your email address:</span>{' '}
            <span className="text-amber-900">
              We sent a verification link to{' '}
              <strong className="font-semibold">{accountUser.email}</strong>. Verify your inbox to
              secure your KARVO account.
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={sending || cooldown > 0}
            onClick={handleResend}
            className="h-8 px-3 rounded-lg bg-amber-900 hover:bg-amber-950 disabled:opacity-55 text-white text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            {sending
              ? 'Sending...'
              : cooldown > 0
              ? `Resend in ${cooldown}s`
              : 'Resend Email'}
          </button>

          <button
            type="button"
            disabled={checking}
            onClick={handleCheck}
            className="h-8 px-3 rounded-lg border border-amber-300 bg-white hover:bg-amber-100/70 disabled:opacity-55 text-amber-950 text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            {checking ? (
              <RefreshCw className="w-3 h-3 animate-spin" />
            ) : (
              <CheckCircle2 className="w-3 h-3 text-emerald-700" />
            )}
            <span>{checking ? 'Checking...' : "I've Verified"}</span>
          </button>

          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss email verification reminder"
            className="w-7 h-7 rounded-lg text-amber-700 hover:text-amber-950 hover:bg-amber-200/60 flex items-center justify-center cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
