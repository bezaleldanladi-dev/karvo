import { Bookmark, Car, Home, MessageSquareText, PlusCircle } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';

export function MobileBottomNav() {
  const { view, setView, setDashboardTab, savedIds, accountUser } = useMarketplace();
  if (view === 'detail') return null;

  const isDealer = accountUser?.role === 'dealer';

  const tabs = [
    {
      key: 'home',
      label: 'Home',
      icon: Home,
      active: view === 'landing',
      onClick: () => setView('landing'),
    },
    {
      key: 'explore',
      label: 'Browse',
      icon: Car,
      active: view === 'marketplace' || view === 'dealer',
      onClick: () => setView('marketplace'),
    },
    isDealer
      ? {
          key: 'sell',
          label: 'Sell',
          icon: PlusCircle,
          active: view === 'create',
          onClick: () => setView('create'),
        }
      : {
          key: 'post',
          label: 'Post',
          icon: PlusCircle,
          active: false,
          onClick: () => setView('community'),
        },
    {
      key: 'community',
      label: 'Community',
      icon: MessageSquareText,
      active: view === 'community',
      onClick: () => setView('community'),
    },
    {
      key: 'saved',
      label: 'Hub',
      icon: Bookmark,
      badge: savedIds.length > 0 ? savedIds.length : undefined,
      active: view === 'dashboard',
      onClick: () => {
        setDashboardTab('saved');
        setView('dashboard');
      },
    },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200"
    >
      <div className="grid grid-cols-5 items-center h-16 px-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={tab.onClick}
              className={`relative flex flex-col items-center justify-center min-h-[44px] py-1 px-1 transition-colors cursor-pointer ${
                tab.active ? 'text-[#1450E8]' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <div className="relative">
                <Icon className="w-5 h-5" strokeWidth={tab.active ? 2.25 : 1.75} />
                {tab.badge !== undefined && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#1450E8] text-white text-[10px] font-mono tabular-nums flex items-center justify-center">
                    {tab.badge}
                  </span>
                )}
              </div>
              <span className="text-[11px] font-medium tracking-tight mt-0.5 whitespace-nowrap">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
