import { CheckCircle2 } from 'lucide-react';
import { BuyerProfile } from './components/BuyerProfile';
import { CarDetail } from './components/CarDetail';
import { CommunityPostModal } from './components/CommunityPostModal';
import { CommunityView } from './components/CommunityView';
import { CompareModal } from './components/CompareModal';
import { CreateListing } from './components/CreateListing';
import { Dashboard } from './components/Dashboard';
import { DealerProfile } from './components/DealerProfile';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { LandingPage } from './components/LandingPage';
import { LoginModal } from './components/LoginModal';
import { Marketplace } from './components/Marketplace';
import { MobileBottomNav } from './components/MobileBottomNav';
import { ProfileSettings } from './components/ProfileSettings';
import { ProtectedRoute } from './components/ProtectedRoute';
import { SiteFooter } from './components/SiteFooter';
import { SuperAdminDashboard } from './components/SuperAdminDashboard';
import { VerificationBanner } from './components/VerificationBanner';
import { MarketplaceProvider, useMarketplace } from './context/MarketplaceContext';

function AppShell() {
  const { view, toastMessage } = useMarketplace();
  const isControlCenter = view === 'super_admin';
  const isAuthRoute = view === 'auth';
  const hideChrome = isControlCenter || isAuthRoute;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      {!hideChrome && <Header />}
      {!hideChrome && <VerificationBanner />}

      <div className="flex-1">
        {view === 'landing' && <LandingPage />}
        {view === 'marketplace' && <Marketplace />}
        {view === 'detail' && <CarDetail />}
        {view === 'create' && (
          <ProtectedRoute requireRole="dealer">
            <CreateListing />
          </ProtectedRoute>
        )}
        {view === 'dashboard' && (
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        )}
        {view === 'community' && <CommunityView />}
        {view === 'dealer' && <DealerProfile />}
        {view === 'buyer' && <BuyerProfile />}
        {view === 'settings' && (
          <ProtectedRoute>
            <ProfileSettings />
          </ProtectedRoute>
        )}
        {view === 'super_admin' && (
          <ProtectedRoute requireRole="staff">
            <SuperAdminDashboard />
          </ProtectedRoute>
        )}
        {view === 'auth' && <LoginModal asRoutePage />}
      </div>

      {!hideChrome && <SiteFooter />}

      {!hideChrome && <MobileBottomNav />}
      {!isAuthRoute && <LoginModal />}
      <CommunityPostModal />
      <CompareModal />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg text-xs sm:text-sm font-medium inline-flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MarketplaceProvider>
        <AppShell />
      </MarketplaceProvider>
    </ErrorBoundary>
  );
}
