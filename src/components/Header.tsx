import { useEffect, useRef, useState } from 'react';
import {
  BadgeCheck,
  Bell,
  ChevronDown,
  Heart,
  LogOut,
  Mail,
  MessageSquare,
  Settings,
  Shield,
  User,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { formatRelativeDate } from '../utils/formatters';
import { GoldenVerifiedBadge } from './GoldenVerifiedBadge';
import { KarvoLogo } from './KarvoLogo';

export function Header() {
  const {
    view,
    setView,
    savedIds,
    threads,
    listings,
    isSignedIn,
    firebaseUser,
    accountUser,
    isSuperAdmin,
    isAdminOrAbove,
    isStaff,
    adminNotifications,
    signOutDemo,
    openAuthModal,
    setDashboardTab,
    setActiveThreadId,
    markThreadRead,
    openDealerProfile,
    openBuyerProfile,
  } = useMarketplace();

  const [openMenu, setOpenMenu] = useState<'account' | 'notifications' | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(event.target as Node)
      ) {
        setOpenMenu(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const unreadTotal = threads.reduce((sum, t) => sum + t.unreadCount, 0);
  const unreadAdminAlerts = isAdminOrAbove
    ? adminNotifications.filter((n) => !n.read).length
    : 0;

  const handleAboutClick = () => {
    setOpenMenu(null);
    if (view !== 'landing') {
      setView('landing');
      window.setTimeout(() => {
        document.getElementById('about-us-section')?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
    } else {
      document.getElementById('about-us-section')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const userInitials = accountUser
    ? accountUser.name
        .split(' ')
        .slice(0, 2)
        .map((w) => w[0])
        .join('')
        .toUpperCase()
    : 'KA';

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-13 md:h-16 flex items-center justify-between gap-3 sm:gap-8">
        {/* Left: Branded Transparent Animated Karvo Logo */}
        <button
          type="button"
          aria-label="Karvo Automobile home"
          onClick={() => {
            setOpenMenu(null);
            setView('landing');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="inline-flex items-center shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1450E8]"
        >
          <KarvoLogo size="sm" imgClassName="sm:h-8" />
        </button>

        {/* Center: Clean single-line links */}
        <nav
          className="hidden md:flex items-center gap-7 text-xs sm:text-sm font-medium text-slate-600"
          aria-label="Main navigation"
        >
          <button
            type="button"
            onClick={() => {
              setOpenMenu(null);
              setView('marketplace');
            }}
            className={`py-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-slate-900 ${
              view === 'marketplace' || view === 'detail' || view === 'dealer'
                ? 'text-[#1450E8] font-semibold'
                : ''
            }`}
          >
            Marketplace
          </button>

          <button
            type="button"
            onClick={() => {
              setOpenMenu(null);
              setView('community');
            }}
            className={`py-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-slate-900 ${
              view === 'community' ? 'text-[#1450E8] font-semibold' : ''
            }`}
          >
            Community
          </button>

          <button
            type="button"
            onClick={handleAboutClick}
            className="py-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-slate-900"
          >
            About us
          </button>

          {!isSignedIn && (
            <button
              type="button"
              onClick={() => {
                setDashboardTab('saved');
                setView('dashboard');
              }}
              className={`py-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-slate-900 ${
                view === 'dashboard' ? 'text-[#1450E8] font-semibold' : ''
              }`}
            >
              Saved
              {savedIds.length > 0 && (
                <span className="ml-1 font-mono text-xs tabular-nums text-slate-400">
                  ({savedIds.length})
                </span>
              )}
            </button>
          )}

          {isStaff && (
            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                setView('super_admin');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                view === 'super_admin'
                  ? 'bg-zinc-950 text-white'
                  : 'bg-zinc-100 text-zinc-900 hover:bg-zinc-200'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>{isSuperAdmin ? 'Super Admin' : 'Staff Desk'}</span>
              {isSuperAdmin && <GoldenVerifiedBadge size="xs" darkSurface={view === 'super_admin'} />}
              {unreadAdminAlerts > 0 && (
                <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-white text-zinc-950 font-mono text-[10px] tabular-nums">
                  {unreadAdminAlerts}
                </span>
              )}
            </button>
          )}
        </nav>

        {/* Right: Authenticated Bell + Profile Menu OR Guest Login + Become a Dealer */}
        {isSignedIn && accountUser ? (
          <div ref={menuContainerRef} className="relative flex items-center gap-2.5 shrink-0">
            {/* Notification Bell Button (Click-only popover) */}
            <div className="relative">
              <button
                type="button"
                aria-label="Notifications"
                aria-expanded={openMenu === 'notifications'}
                onClick={() =>
                  setOpenMenu((prev) => (prev === 'notifications' ? null : 'notifications'))
                }
                className="w-9 h-9 rounded-full border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-700 relative cursor-pointer transition-colors"
              >
                <Bell className="w-4 h-4" />
                {unreadTotal > 0 && (
                  <span className="absolute top-1.5 right-2 w-2 h-2 rounded-full bg-[#1450E8]" />
                )}
              </button>

              {openMenu === 'notifications' && (
                <div className="absolute right-0 top-full mt-2 w-72 bg-white border border-slate-200 rounded-2xl shadow-[0_14px_38px_rgba(15,23,42,0.12)] overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900">Notifications</span>
                    <span className="text-[11px] font-mono tabular-nums text-slate-400">
                      {unreadTotal} unread
                    </span>
                  </div>
                  <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto">
                    {threads.slice(0, 4).map((t) => {
                      const car = listings.find((l) => l.id === t.listingId);
                      const lastMsg = t.messages[t.messages.length - 1];
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            setActiveThreadId(t.id);
                            markThreadRead(t.id);
                            setDashboardTab('messages');
                            setView('dashboard');
                            setOpenMenu(null);
                          }}
                          className="w-full px-4 py-3 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-900 truncate">
                              {car ? `${car.year} ${car.make} ${car.model}` : t.buyerName}
                            </span>
                            {t.unreadCount > 0 && (
                              <span className="w-2 h-2 rounded-full bg-[#1450E8] shrink-0" />
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">
                            {lastMsg?.text ||
                              (lastMsg?.attachedListingId
                                ? 'Shared a car listing'
                                : 'New message')}
                          </p>
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            {formatRelativeDate(t.updatedAt)}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Account Profile Trigger (Click-only dropdown matching image_99c9e28f.png) */}
            <button
              type="button"
              aria-expanded={openMenu === 'account'}
              onClick={() => setOpenMenu((prev) => (prev === 'account' ? null : 'account'))}
              className="flex items-center gap-2 py-1 pl-1 pr-1.5 rounded-full hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <div className="w-9 h-9 rounded-full bg-[#18181B] text-white text-[11px] font-bold flex items-center justify-center shrink-0 overflow-hidden">
                {accountUser.avatarUrl ? (
                  <img
                    src={accountUser.avatarUrl}
                    alt={accountUser.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  userInitials
                )}
              </div>
              <span className="hidden sm:inline text-xs sm:text-sm font-medium text-slate-900 max-w-[140px] truncate">
                {accountUser.name}
              </span>
              {isSuperAdmin ? (
                <span className="hidden sm:inline-flex items-center shrink-0">
                  <GoldenVerifiedBadge size="sm" />
                </span>
              ) : (
                accountUser.role === 'dealer' &&
                accountUser.verified && (
                  <BadgeCheck className="hidden sm:inline w-4 h-4 text-[#1450E8] shrink-0" />
                )
              )}
              <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            </button>

              {openMenu === 'account' && (
              <div
                role="menu"
                className="absolute right-0 top-full mt-2 w-56 bg-white border border-slate-200 rounded-2xl shadow-[0_14px_38px_rgba(15,23,42,0.12)] py-2 z-50"
              >
                {firebaseUser && !firebaseUser.emailVerified && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setView('settings');
                      setOpenMenu(null);
                    }}
                    className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-semibold text-amber-900 bg-amber-50 hover:bg-amber-100/80 cursor-pointer border-b border-amber-100 mb-1"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Mail className="w-4 h-4 text-amber-700" />
                      <span>Verify Email</span>
                    </span>
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                  </button>
                )}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setDashboardTab('messages');
                    setView('dashboard');
                    setOpenMenu(null);
                  }}
                  className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <MessageSquare className="w-4 h-4 text-slate-500" />
                    <span>Messages</span>
                  </span>
                  {unreadTotal > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1450E8] font-mono text-[10px] tabular-nums">
                      {unreadTotal}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setDashboardTab('saved');
                    setView('dashboard');
                    setOpenMenu(null);
                  }}
                  className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Heart className="w-4 h-4 text-slate-500" />
                    <span>Saved Cars</span>
                  </span>
                  {savedIds.length > 0 && (
                    <span className="font-mono text-[11px] tabular-nums text-slate-400">
                      {savedIds.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    if (accountUser.role === 'dealer' && accountUser.dealerId) {
                      openDealerProfile(accountUser.dealerId);
                    } else {
                      openBuyerProfile(accountUser.name);
                    }
                    setOpenMenu(null);
                  }}
                  className="w-full px-4 py-2.5 flex items-center gap-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                >
                  <User className="w-4 h-4 text-slate-500" />
                  <span>My Profile</span>
                </button>

                {isStaff && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setView('super_admin');
                      setOpenMenu(null);
                    }}
                    className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-semibold text-zinc-900 bg-zinc-50 hover:bg-zinc-100 cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Shield className="w-4 h-4 text-zinc-900" />
                      <span>{isSuperAdmin ? 'Super Admin Console' : 'KARVO Staff Console'}</span>
                      {isSuperAdmin && <GoldenVerifiedBadge size="xs" />}
                    </span>
                    {unreadAdminAlerts > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-zinc-950 text-white font-mono text-[10px] tabular-nums">
                        {unreadAdminAlerts}
                      </span>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setView('settings');
                    setOpenMenu(null);
                  }}
                  className="w-full px-4 py-2.5 flex items-center gap-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                >
                  <Settings className="w-4 h-4 text-slate-500" />
                  <span>Settings</span>
                </button>

                <div className="my-1 border-t border-slate-100" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOpenMenu(null);
                    signOutDemo();
                  }}
                  className="w-full px-4 py-2.5 flex items-center gap-2.5 text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign out</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => openAuthModal('login', 'buyer')}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-4 h-8 sm:h-9 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] sm:text-xs font-medium text-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Login
            </button>

            <button
              type="button"
              onClick={() => openAuthModal('signup', 'dealer')}
              className="inline-flex items-center px-2.5 sm:px-4 h-8 sm:h-9 rounded-lg bg-[#1450E8] hover:bg-[#1E40AF] text-white text-[11px] sm:text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Become a Dealer</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
