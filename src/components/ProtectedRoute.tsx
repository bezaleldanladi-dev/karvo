import type { ReactNode } from 'react';
import { AlertTriangle, Lock, LogIn, ShieldCheck, UserPlus } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { KarvoLogo } from './KarvoLogo';

interface ProtectedRouteProps {
  children: ReactNode;
  requireRole?: 'dealer' | 'staff' | 'super_admin';
}

export function ProtectedRoute({ children, requireRole }: ProtectedRouteProps) {
  const {
    authReady,
    isSignedIn,
    accountUser,
    isStaff,
    isSuperAdmin,
    openAuthModal,
    signInWithGoogle,
    signOutDemo,
    setView,
  } = useMarketplace();

  if (!authReady) {
    return (
      <main className="min-h-[70vh] flex items-center justify-center px-4 py-16">
        <div className="text-center space-y-3">
          <div className="mx-auto flex justify-center">
            <KarvoLogo size="sm" />
          </div>
          <div className="w-8 h-8 border-2 border-[#1450E8] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-medium text-slate-500">Verifying your KARVO session...</p>
        </div>
      </main>
    );
  }

  if (!isSignedIn || !accountUser) {
    return (
      <main className="min-h-[72vh] flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-7 sm:p-9 text-center shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] text-[#1450E8] flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="mt-4 text-xl font-bold tracking-tight text-slate-900">
            {requireRole === 'staff' || requireRole === 'super_admin'
              ? 'Sign in to KARVO Control Center'
              : requireRole === 'dealer'
              ? 'Verified Dealer Sign In Required'
              : 'Sign in to continue'}
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-slate-500 leading-relaxed">
            {requireRole === 'staff' || requireRole === 'super_admin'
              ? 'Authenticate with an authorized KARVO company owner, admin, or support agent account.'
              : requireRole === 'dealer'
              ? 'Only signed-in verified dealerships can publish vehicles for sale on KARVO.'
              : 'Sign in or create a free KARVO account to access your dashboard, messages, saved cars, and profile settings.'}
          </p>

          <div className="mt-6 space-y-2.5">
            {requireRole === 'staff' || requireRole === 'super_admin' ? (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="w-full h-11 px-4 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign In with Google</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => openAuthModal('login', requireRole === 'dealer' ? 'dealer' : 'buyer')}
              className="w-full h-11 px-4 rounded-xl bg-[#1450E8] hover:bg-[#1E40AF] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Log In to KARVO</span>
            </button>

            <button
              type="button"
              onClick={() =>
                openAuthModal('signup', requireRole === 'dealer' ? 'dealer' : 'buyer')
              }
              className="w-full h-11 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>
                {requireRole === 'dealer' ? 'Register as Verified Dealer' : 'Create Account'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setView('marketplace')}
              className="w-full h-10 px-4 rounded-xl text-xs font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Return to Marketplace
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (accountUser.accountStatus === 'suspended') {
    return (
      <main className="min-h-[72vh] flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full bg-white border border-rose-200 rounded-2xl p-7 sm:p-9 text-center">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-900">Account Suspended</h1>
          <p className="mt-2 text-xs sm:text-sm text-slate-500 leading-relaxed">
            Your KARVO account ({accountUser.email}) has been suspended by administration. Contact{' '}
            <span className="font-medium text-slate-700">Karvogroup@outlook.com</span> for review.
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => setView('marketplace')}
              className="h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer"
            >
              Browse Public Marketplace
            </button>
            <button
              type="button"
              onClick={() => void signOutDemo()}
              className="h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (requireRole === 'dealer' && accountUser.role !== 'dealer' && !isSuperAdmin) {
    return (
      <main className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-28 md:pb-20">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-10 text-center">
          <div className="w-12 h-12 rounded-full bg-[#EFF6FF] text-[#1450E8] flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="mt-4 text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Only Verified Dealers Can List Cars for Sale
          </h1>
          <p className="mt-2.5 text-sm text-slate-500 leading-relaxed max-w-md mx-auto">
            Your current account is registered as a Buyer. To protect marketplace trust, only
            verified dealerships can publish vehicles for sale.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => openAuthModal('signup', 'dealer')}
              className="h-10 px-5 rounded-xl bg-[#1450E8] hover:bg-[#1E40AF] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              Register as Verified Dealer
            </button>
            <button
              type="button"
              onClick={() => setView('marketplace')}
              className="h-10 px-5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-medium transition-colors cursor-pointer"
            >
              Browse Marketplace
            </button>
          </div>
        </div>
      </main>
    );
  }

  if ((requireRole === 'staff' && !isStaff) || (requireRole === 'super_admin' && !isSuperAdmin)) {
    return (
      <main className="min-h-[80vh] bg-[#F4F4F5] flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full bg-white border border-zinc-200 rounded-2xl p-8 text-center shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-zinc-950 text-white flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="mt-5 text-xl font-bold tracking-tight text-zinc-950">
            Restricted Company Control Center
          </h1>
          <p className="mt-2 text-xs text-zinc-600 leading-relaxed">
            Signed in as <strong>{accountUser.email}</strong>. This enterprise console is restricted
            to verified KARVO administrators and support agents.
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="h-11 px-5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold cursor-pointer transition-colors"
            >
              Switch Google Account
            </button>
            <button
              type="button"
              onClick={() => setView('marketplace')}
              className="h-11 px-5 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 text-xs font-medium cursor-pointer transition-colors"
            >
              Return to Marketplace
            </button>
          </div>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}
