import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  BarChart3,
  Bell,
  Car,
  Check,
  CheckCircle2,
  Eye,
  FileCheck2,
  FileText,
  Filter,
  Headphones,
  Image as ImageIcon,
  Lock,
  Menu,
  MessageSquare,
  RefreshCw,
  Search,
  Send,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Trash2,
  UserCheck,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { formatMileage, formatNaira, formatRelativeDate } from '../utils/formatters';
import { SUPER_ADMIN_EMAIL } from '../firebase';
import { GoldenVerifiedBadge } from './GoldenVerifiedBadge';
import { KarvoLogo } from './KarvoLogo';
import { VehicleVisual } from './VehicleVisual';
import type {
  AdminPermission,
  BuyerUploadStatus,
  DealerVerificationRecord,
  DealerVerificationStatus,
  PrivateKycDocument,
  VehicleModerationStatus,
} from '../types/marketplace';

type AdminSectionId =
  | 'overview'
  | 'users'
  | 'dealers'
  | 'verification'
  | 'vehicles'
  | 'uploads'
  | 'chats'
  | 'support'
  | 'offers'
  | 'notifications'
  | 'reports'
  | 'admins'
  | 'audit'
  | 'settings';

interface ConfirmDialogState {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => Promise<void> | void;
}

const ALL_PERMISSIONS: { id: AdminPermission; label: string }[] = [
  { id: 'manage_users', label: 'Manage Users & Suspensions' },
  { id: 'moderate_vehicles', label: 'Moderate Dealer Vehicles' },
  { id: 'moderate_uploads', label: 'Moderate Buyer Uploads' },
  { id: 'manage_support', label: 'Support & Agent Operations' },
  { id: 'view_offers', label: 'View Offers & Transactions' },
  { id: 'manage_reports', label: 'Manage Reports & Flags' },
];

function StatusChip({ label, dark = false }: { label: string; dark?: boolean }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-semibold uppercase tracking-wide border ${
        dark
          ? 'bg-zinc-950 text-white border-zinc-950'
          : 'bg-zinc-100 text-zinc-900 border-zinc-300'
      }`}
    >
      {label.replace(/_/g, ' ')}
    </span>
  );
}

export function SuperAdminDashboard() {
  const {
    authReady,
    firebaseUser,
    accountUser,
    isSuperAdmin,
    isAdminOrAbove,
    isStaff,
    hasPermission,
    signInWithGoogle,
    setView,
    openCarDetail,
    openDealerProfile,
    openBuyerProfile,
    listings,
    dealers,
    userAccounts,
    adminRoleAssignments,
    dealerVerifications,
    buyerUploads,
    threads,
    offers,
    adminNotifications,
    auditLogs,
    reports,
    posts,
    platformSettings,
    superAdminBadges,
    loadVerificationDocuments,
    reviewDealerVerification,
    moderateVehicleListing,
    deleteListing,
    moderateBuyerUpload,
    deleteCommunityPostByAdmin,
    inspectChatSilently,
    markDealerUnavailable,
    assignSupportAgent,
    takeOverSupportChat,
    resolveSupportChat,
    sendKarvoSupportReply,
    toggleUserSuspension,
    deleteUserByAdmin,
    promoteUserToSuperAdmin,
    promoteUserByEmailToSuperAdmin,
    revokeSuperAdminRole,
    assignAdminOrAgentRole,
    revokeAdminOrAgentRole,
    updatePlatformSettings,
    markAdminNotificationRead,
    markAllAdminNotificationsRead,
    updateReportStatus,
    refreshStaffData,
  } = useMarketplace();

  const [section, setSection] = useState<AdminSectionId>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);

  // Users & Dealers filter
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<string>('ALL');
  const [dealerSearch, setDealerSearch] = useState('');

  // Dealer Verification state
  const [kycFilter, setKycFilter] = useState<'ALL' | DealerVerificationStatus>('ALL');
  const [selectedKycId, setSelectedKycId] = useState<string | null>(null);
  const [kycDocsMap, setKycDocsMap] = useState<Record<string, PrivateKycDocument[]>>({});
  const [kycDocsLoading, setKycDocsLoading] = useState(false);
  const [kycDecisionNote, setKycDecisionNote] = useState('');
  const [kycAdditionalDocsInput, setKycAdditionalDocsInput] = useState('');
  const [previewDoc, setPreviewDoc] = useState<PrivateKycDocument | null>(null);

  // Vehicle Moderation state
  const [vehicleFilter, setVehicleFilter] = useState<'ALL' | VehicleModerationStatus>('ALL');
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const [vehicleSlideIdx, setVehicleSlideIdx] = useState(0);
  const [vehicleModReason, setVehicleModReason] = useState('');

  // Buyer Upload Moderation state
  const [uploadFilter, setUploadFilter] = useState<'ALL' | BuyerUploadStatus>('ALL');
  const [selectedUploadId, setSelectedUploadId] = useState<string | null>(null);
  const [uploadModReason, setUploadModReason] = useState('');

  // Chat Monitoring state
  const [selectedMonitorThreadId, setSelectedMonitorThreadId] = useState<string | null>(null);
  const [chatSearch, setChatSearch] = useState('');

  // Support & Agent Management state
  const [selectedSupportThreadId, setSelectedSupportThreadId] = useState<string | null>(null);
  const [supportFilter, setSupportFilter] = useState<'unresolved' | 'all'>('unresolved');
  const [supportReplyText, setSupportReplyText] = useState('');
  const [assignAgentUid, setAssignAgentUid] = useState('');

  // Offers & Notifications filter
  const [offerFilter, setOfferFilter] = useState<'ALL' | 'PENDING' | 'ACCEPTED' | 'REJECTED'>('ALL');
  const [notifFilter, setNotifFilter] = useState<string>('ALL');

  // Admin & Agent Role Management form + Simple Super Admin Promotion
  const [promoUserUid, setPromoUserUid] = useState('');
  const [promoEmailInput, setPromoEmailInput] = useState('');
  const [promoBusy, setPromoBusy] = useState(false);
  const [newStaffUid, setNewStaffUid] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<'SUPER_ADMIN' | 'ADMIN' | 'AGENT'>('ADMIN');
  const [newStaffPerms, setNewStaffPerms] = useState<AdminPermission[]>([
    'moderate_vehicles',
    'moderate_uploads',
    'manage_support',
  ]);

  // Audit logs search
  const [auditSearch, setAuditSearch] = useState('');

  // Platform Settings draft
  const [settingsDraft, setSettingsDraft] = useState(platformSettings);
  const [newCategoryInput, setNewCategoryInput] = useState('');

  useEffect(() => {
    setSettingsDraft(platformSettings);
  }, [platformSettings]);

  const navItems = useMemo(() => {
    const isAgentOnly = accountUser?.systemRole === 'AGENT';
    const all: {
      id: AdminSectionId;
      label: string;
      icon: typeof Activity;
      badge?: number;
      visible: boolean;
    }[] = [
      { id: 'overview', label: 'Overview', icon: Activity, visible: !isAgentOnly },
      {
        id: 'users',
        label: 'User Management',
        icon: Users,
        badge: userAccounts.length,
        visible: isSuperAdmin || hasPermission('manage_users'),
      },
      {
        id: 'dealers',
        label: 'Dealer Management',
        icon: BadgeCheck,
        visible: isSuperAdmin || hasPermission('manage_users'),
      },
      {
        id: 'verification',
        label: 'Dealer Verification',
        icon: ShieldCheck,
        badge: dealerVerifications.filter(
          (v) => v.status === 'PENDING' || v.status === 'UNDER_REVIEW'
        ).length,
        visible: isSuperAdmin,
      },
      {
        id: 'vehicles',
        label: 'Vehicle Moderation',
        icon: Car,
        badge: listings.filter((l) => l.moderationStatus === 'PENDING_REVIEW').length,
        visible: isSuperAdmin || hasPermission('moderate_vehicles'),
      },
      {
        id: 'uploads',
        label: 'Buyer Upload Review',
        icon: ImageIcon,
        badge: buyerUploads.filter((u) => u.moderationStatus === 'PENDING').length,
        visible: isSuperAdmin || hasPermission('moderate_uploads'),
      },
      {
        id: 'chats',
        label: 'Chat Monitoring',
        icon: Eye,
        visible: isSuperAdmin || isAdminOrAbove,
      },
      {
        id: 'support',
        label: 'Support & Agents',
        icon: Headphones,
        badge: threads.filter(
          (t) =>
            t.dealerUnavailable ||
            (t.supportStatus && t.supportStatus !== 'none' && t.supportStatus !== 'resolved')
        ).length,
        visible: isSuperAdmin || hasPermission('manage_support') || isAgentOnly,
      },
      {
        id: 'offers',
        label: 'Offers & Transactions',
        icon: FileCheck2,
        badge: offers.filter((o) => o.status === 'ACCEPTED').length,
        visible: isSuperAdmin || hasPermission('view_offers'),
      },
      {
        id: 'notifications',
        label: 'Notifications',
        icon: Bell,
        badge: adminNotifications.filter((n) => !n.read).length,
        visible: isSuperAdmin || isAdminOrAbove,
      },
      {
        id: 'reports',
        label: 'Reports & Analytics',
        icon: BarChart3,
        badge: reports.filter((r) => (r.status ?? 'OPEN') === 'OPEN').length,
        visible: isSuperAdmin || hasPermission('manage_reports'),
      },
      {
        id: 'admins',
        label: 'Admin Management',
        icon: UserCog,
        visible: isSuperAdmin,
      },
      {
        id: 'audit',
        label: 'Audit Logs',
        icon: FileText,
        visible: isSuperAdmin,
      },
      {
        id: 'settings',
        label: 'Platform Settings',
        icon: Sliders,
        visible: isSuperAdmin,
      },
    ];
    return all.filter((item) => item.visible);
  }, [
    accountUser?.systemRole,
    isSuperAdmin,
    isAdminOrAbove,
    hasPermission,
    userAccounts,
    dealerVerifications,
    listings,
    buyerUploads,
    threads,
    offers,
    adminNotifications,
    reports,
  ]);

  useEffect(() => {
    if (navItems.length > 0 && !navItems.some((item) => item.id === section)) {
      setSection(navItems[0].id);
    }
  }, [navItems, section]);

  const activeKyc: DealerVerificationRecord | undefined =
    dealerVerifications.find((v) => v.id === selectedKycId) ?? dealerVerifications[0];

  const activeVehicle = listings.find((v) => v.id === selectedVehicleId) ?? listings[0];
  const activeUpload = buyerUploads.find((u) => u.id === selectedUploadId) ?? buyerUploads[0];
  const activeMonitorThread =
    threads.find((t) => t.id === selectedMonitorThreadId) ?? threads[0];

  const activeAgents = useMemo(
    () =>
      adminRoleAssignments.filter(
        (a) => a.status === 'active' && (a.role === 'AGENT' || a.role === 'ADMIN')
      ),
    [adminRoleAssignments]
  );

  // Loading state
  if (!authReady) {
    return (
      <div className="min-h-[70vh] bg-white flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-zinc-950 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-mono uppercase tracking-wider text-zinc-600">
            Verifying KARVO Credentials...
          </p>
        </div>
      </div>
    );
  }

  // Strict server-verified authorization gate
  if (!isStaff) {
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
            This enterprise console is restricted to the verified KARVO company owner and
            authorized administrators or support agents. Frontend role spoofing is blocked by
            server security rules.
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="h-11 px-5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold cursor-pointer transition-colors"
            >
              Sign In with Verified Google Account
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

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshStaffData();
    } finally {
      setRefreshing(false);
    }
  };

  const handleSelectKyc = async (record: DealerVerificationRecord) => {
    setSelectedKycId(record.id);
    setKycDecisionNote('');
    setKycAdditionalDocsInput(record.requestedAdditionalDocs ?? '');
    if (!kycDocsMap[record.id]) {
      setKycDocsLoading(true);
      try {
        const docs = await loadVerificationDocuments(record.id);
        setKycDocsMap((prev) => ({ ...prev, [record.id]: docs }));
      } finally {
        setKycDocsLoading(false);
      }
    }
  };

  const handleSelectMonitorThread = async (threadId: string) => {
    setSelectedMonitorThreadId(threadId);
    await inspectChatSilently(threadId);
  };

  const filteredUsers = [...userAccounts]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .filter((u) => {
      const matchesRole = userRoleFilter === 'ALL' || u.role === userRoleFilter;
      const q = userSearch.trim().toLowerCase();
      const matchesQuery =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q);
      return matchesRole && matchesQuery;
    });

  const filteredDealers = dealers.filter((d) => {
    const q = dealerSearch.trim().toLowerCase();
    return (
      !q ||
      d.name.toLowerCase().includes(q) ||
      d.cacNumber.toLowerCase().includes(q) ||
      d.city.toLowerCase().includes(q)
    );
  });

  const filteredKycs = dealerVerifications.filter(
    (v) => kycFilter === 'ALL' || v.status === kycFilter
  );

  const filteredVehicles = listings.filter(
    (v) => vehicleFilter === 'ALL' || (v.moderationStatus ?? 'APPROVED') === vehicleFilter
  );

  const filteredUploads = buyerUploads.filter(
    (u) => uploadFilter === 'ALL' || u.moderationStatus === uploadFilter
  );

  const filteredMonitorThreads = threads.filter((t) => {
    const q = chatSearch.trim().toLowerCase();
    if (!q) return true;
    const car = listings.find((l) => l.id === t.listingId);
    const dealer = dealers.find((d) => d.id === t.dealerId);
    return (
      t.buyerName.toLowerCase().includes(q) ||
      (dealer?.name ?? '').toLowerCase().includes(q) ||
      (car ? `${car.year} ${car.make} ${car.model}`.toLowerCase().includes(q) : false)
    );
  });

  const supportQueueThreads = threads.filter((t) => {
    if (supportFilter === 'all') return true;
    return (
      t.dealerUnavailable ||
      (t.supportStatus && t.supportStatus !== 'none' && t.supportStatus !== 'resolved')
    );
  });

  const activeSupportThread =
    supportQueueThreads.find((t) => t.id === selectedSupportThreadId) ?? supportQueueThreads[0];

  const filteredOffers = offers.filter((o) => offerFilter === 'ALL' || o.status === offerFilter);
  const filteredNotifications = adminNotifications.filter(
    (n) => notifFilter === 'ALL' || n.type === notifFilter
  );
  const filteredAuditLogs = auditLogs.filter((l) => {
    const q = auditSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      l.action.toLowerCase().includes(q) ||
      l.actorEmail.toLowerCase().includes(q) ||
      l.summary.toLowerCase().includes(q)
    );
  });

  // Analytics metrics
  const cityCounts = Object.entries(
    listings.reduce<Record<string, number>>((acc, item) => {
      acc[item.city] = (acc[item.city] ?? 0) + 1;
      return acc;
    }, {})
  );
  const bodyTypeCounts = Object.entries(
    listings.reduce<Record<string, number>>((acc, item) => {
      acc[item.bodyType] = (acc[item.bodyType] ?? 0) + 1;
      return acc;
    }, {})
  );

  return (
    <div className="min-h-screen bg-[#F4F4F5] text-zinc-950 flex flex-col">
      {/* Top Enterprise Bar */}
      <header className="sticky top-0 z-40 h-13 md:h-16 bg-white/95 backdrop-blur-md text-slate-900 border-b border-slate-200/80 px-3 sm:px-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileNavOpen((prev) => !prev)}
            aria-label="Toggle admin navigation"
            className="lg:hidden w-8 h-8 sm:w-9 sm:h-9 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-700 cursor-pointer shrink-0"
          >
            {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>

          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setSection('overview')}
              aria-label="Super Admin overview"
              className="inline-flex items-center shrink-0 cursor-pointer"
            >
              <KarvoLogo size="sm" />
            </button>
            <div className="hidden sm:block h-5 w-px bg-slate-200 shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <p className="text-xs font-bold tracking-wide uppercase text-slate-900 truncate">
                  <span className="sm:hidden">{isSuperAdmin ? 'Super Admin' : 'Staff Desk'}</span>
                  <span className="hidden sm:inline">
                    {isSuperAdmin ? 'Super Admin Control System' : 'KARVO Staff Operations'}
                  </span>
                </p>
                {isSuperAdmin && (
                  <>
                    <span className="sm:hidden inline-flex items-center">
                      <GoldenVerifiedBadge size="xs" />
                    </span>
                    <span className="hidden sm:inline-flex items-center">
                      <GoldenVerifiedBadge size="xs" showLabel label="Golden Verified" />
                    </span>
                  </>
                )}
              </div>
              <p className="hidden sm:block text-[11px] font-mono text-slate-500 truncate">
                {accountUser?.email} · {accountUser?.systemRole}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={refreshing}
            aria-label="Sync dashboard data"
            className="w-8 h-8 sm:w-auto sm:h-9 sm:px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Sync</span>
          </button>
          <button
            type="button"
            onClick={() => setView('marketplace')}
            className="h-8 sm:h-9 px-2.5 sm:px-3.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-white text-[11px] sm:text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Marketplace</span>
          </button>
        </div>
      </header>

      <div className="flex-1 flex relative">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-white border-r border-zinc-200 py-4 px-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`w-full px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  active
                    ? 'bg-zinc-950 text-white'
                    : 'text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full font-mono text-[10px] tabular-nums shrink-0 ${
                      active ? 'bg-white text-zinc-950' : 'bg-zinc-950 text-white'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        {/* Mobile / Tablet Slide Drawer */}
        {mobileNavOpen && (
          <div className="lg:hidden fixed inset-0 top-13 md:top-16 z-30 flex">
            <div className="w-72 bg-white border-r border-zinc-200 p-3 space-y-1 overflow-y-auto shadow-xl">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSection(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer ${
                      active ? 'bg-zinc-950 text-white' : 'text-zinc-700 hover:bg-zinc-100'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </span>
                    {typeof item.badge === 'number' && item.badge > 0 && (
                      <span
                        className={`px-1.5 py-0.5 rounded-full font-mono text-[10px] ${
                          active ? 'bg-white text-zinc-950' : 'bg-zinc-950 text-white'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              aria-label="Close navigation menu"
              onClick={() => setMobileNavOpen(false)}
              className="flex-1 bg-black/40"
            />
          </div>
        )}

        {/* Main Enterprise Content */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full space-y-6">
          {/* Mobile Section Quick Pills */}
          <div className="lg:hidden flex items-center gap-2 overflow-x-auto pb-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap border cursor-pointer ${
                  section === item.id
                    ? 'bg-zinc-950 text-white border-zinc-950'
                    : 'bg-white text-zinc-700 border-zinc-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* 1. OVERVIEW */}
          {section === 'overview' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
                  Enterprise Overview
                </h1>
                <p className="text-xs text-zinc-600 mt-1">
                  Real-time operational control across KARVO accounts, dealerships, moderation,
                  negotiations, and support.
                </p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: 'Registered Accounts', value: userAccounts.length, target: 'users' as const },
                  { label: 'Dealerships', value: dealers.length, target: 'dealers' as const },
                  {
                    label: 'Pending KYC Apps',
                    value: dealerVerifications.filter((v) => v.status === 'PENDING' || v.status === 'UNDER_REVIEW').length,
                    target: 'verification' as const,
                  },
                  {
                    label: 'Vehicles Pending Review',
                    value: listings.filter((l) => l.moderationStatus === 'PENDING_REVIEW').length,
                    target: 'vehicles' as const,
                  },
                  {
                    label: 'Buyer Uploads Pending',
                    value: buyerUploads.filter((u) => u.moderationStatus === 'PENDING').length,
                    target: 'uploads' as const,
                  },
                  {
                    label: 'Open Support Chats',
                    value: threads.filter((t) => t.dealerUnavailable || (t.supportStatus && t.supportStatus !== 'none' && t.supportStatus !== 'resolved')).length,
                    target: 'support' as const,
                  },
                  {
                    label: 'Accepted Offers',
                    value: offers.filter((o) => o.status === 'ACCEPTED').length,
                    target: 'offers' as const,
                  },
                  {
                    label: 'Unread Alerts',
                    value: adminNotifications.filter((n) => !n.read).length,
                    target: 'notifications' as const,
                  },
                ].map((kpi) => {
                  const allowed = navItems.some((n) => n.id === kpi.target);
                  return (
                    <button
                      key={kpi.label}
                      type="button"
                      disabled={!allowed}
                      onClick={() => allowed && setSection(kpi.target)}
                      className="bg-white border border-zinc-200 hover:border-zinc-950 rounded-2xl p-5 text-left transition-colors cursor-pointer disabled:cursor-default"
                    >
                      <p className="text-xs font-medium text-zinc-500">{kpi.label}</p>
                      <p className="mt-2 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-zinc-950">
                        {kpi.value}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Recent Notifications */}
                <div className="bg-white border border-zinc-200 rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-bold text-zinc-950">Recent System Notifications</h2>
                    <button
                      type="button"
                      onClick={() => setSection('notifications')}
                      className="text-xs font-semibold text-zinc-950 hover:underline cursor-pointer"
                    >
                      View all
                    </button>
                  </div>
                  <div className="divide-y divide-zinc-100">
                    {adminNotifications.slice(0, 5).map((n) => (
                      <div key={n.id} className="py-3 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <StatusChip label={n.type} dark={!n.read} />
                            <span className="text-[11px] font-mono text-zinc-400">
                              {formatRelativeDate(n.createdAt)}
                            </span>
                          </div>
                          <p className="mt-1 text-xs font-semibold text-zinc-900">{n.title}</p>
                          <p className="text-xs text-zinc-600 line-clamp-2">{n.message}</p>
                        </div>
                      </div>
                    ))}
                    {adminNotifications.length === 0 && (
                      <p className="py-6 text-xs text-zinc-500 text-center">No alerts recorded yet.</p>
                    )}
                  </div>
                </div>

                {/* Recent Audit Logs (Super Admin) or Support Queue */}
                <div className="bg-white border border-zinc-200 rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-bold text-zinc-950">
                      {isSuperAdmin ? 'Latest Audit Activity' : 'Active Support Queue'}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setSection(isSuperAdmin ? 'audit' : 'support')}
                      className="text-xs font-semibold text-zinc-950 hover:underline cursor-pointer"
                    >
                      Open log
                    </button>
                  </div>
                  {isSuperAdmin ? (
                    <div className="divide-y divide-zinc-100">
                      {auditLogs.slice(0, 5).map((log) => (
                        <div key={log.id} className="py-3">
                          <div className="flex items-center justify-between gap-2">
                            <StatusChip label={log.action} />
                            <span className="text-[11px] font-mono text-zinc-400">
                              {formatRelativeDate(log.createdAt)}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-zinc-800">{log.summary}</p>
                          <p className="text-[11px] font-mono text-zinc-500 mt-0.5">
                            {log.actorEmail} ({log.actorRole})
                          </p>
                        </div>
                      ))}
                      {auditLogs.length === 0 && (
                        <p className="py-6 text-xs text-zinc-500 text-center">
                          Sensitive administrative actions will appear here.
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="divide-y divide-zinc-100">
                      {supportQueueThreads.slice(0, 5).map((t) => (
                        <div key={t.id} className="py-3 flex items-center justify-between gap-2">
                          <div>
                            <p className="text-xs font-semibold text-zinc-900">{t.buyerName}</p>
                            <p className="text-[11px] text-zinc-500">
                              Status: {t.supportStatus ?? 'open'}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedSupportThreadId(t.id);
                              setSection('support');
                            }}
                            className="px-3 py-1.5 rounded-lg bg-zinc-950 text-white text-xs font-semibold cursor-pointer"
                          >
                            Assist
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 2. USER MANAGEMENT */}
          {section === 'users' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold text-zinc-950">
                    User Management ({userAccounts.length})
                  </h1>
                  <p className="text-xs text-zinc-600 mt-0.5">
                    Live view of every registered buyer, dealer, and staff account. New signups
                    appear automatically.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Search name, email, UID..."
                      className="h-9 pl-8 pr-3 rounded-xl border border-zinc-200 bg-white text-xs focus:outline-none focus:border-zinc-950"
                    />
                  </div>
                  <select
                    value={userRoleFilter}
                    onChange={(e) => setUserRoleFilter(e.target.value)}
                    className="h-9 px-3 rounded-xl border border-zinc-200 bg-white text-xs"
                  >
                    <option value="ALL">All Roles</option>
                    <option value="BUYER">Buyer</option>
                    <option value="DEALER">Dealer</option>
                    <option value="AGENT">Agent</option>
                    <option value="ADMIN">Admin</option>
                    <option value="SUPER_ADMIN">Super Admin</option>
                  </select>
                </div>
              </div>

              <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-600 font-semibold">
                      <tr>
                        <th className="px-4 py-3">Account</th>
                        <th className="px-4 py-3">Role</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Created</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {filteredUsers.map((u) => {
                        const isRootOwner =
                          u.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();
                        return (
                          <tr key={u.uid} className="hover:bg-zinc-50/70">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-1.5">
                                <p className="font-semibold text-zinc-950">{u.name}</p>
                                {u.role === 'SUPER_ADMIN' && (
                                  <GoldenVerifiedBadge size="sm" />
                                )}
                              </div>
                              <p className="text-[11px] font-mono text-zinc-500">{u.email}</p>
                              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium ${
                                    u.emailVerified
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      : 'bg-amber-50 text-amber-800 border border-amber-200'
                                  }`}
                                >
                                  {u.emailVerified ? 'Email Verified' : 'Email Unverified'}
                                </span>
                                {u.authProvider && (
                                  <span className="text-[10px] text-zinc-400">
                                    via {u.authProvider === 'google.com' ? 'Google' : 'Email'}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="inline-flex items-center gap-1.5">
                                <StatusChip label={u.role} dark={u.role === 'SUPER_ADMIN'} />
                                {isRootOwner && (
                                  <span className="text-[10px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                                    Owner
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <StatusChip label={u.status} dark={u.status === 'suspended'} />
                            </td>
                            <td className="px-4 py-3 font-mono text-zinc-500">
                              {formatRelativeDate(u.createdAt)}
                            </td>
                            <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => {
                                  if (u.role === 'DEALER' && u.dealerId) {
                                    openDealerProfile(u.dealerId);
                                  } else {
                                    openBuyerProfile(u.name);
                                  }
                                }}
                                className="px-2.5 py-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 font-medium cursor-pointer"
                              >
                                View Profile
                              </button>
                              {isSuperAdmin &&
                                u.role !== 'SUPER_ADMIN' &&
                                u.status !== 'suspended' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setConfirmDialog({
                                        title: `Make ${u.name} a Super Admin?`,
                                        description:
                                          'Grants full Super Admin control and awards the Golden Verified Badge across KARVO.',
                                        confirmLabel: 'Make Super Admin',
                                        onConfirm: () =>
                                          promoteUserToSuperAdmin({
                                            uid: u.uid,
                                            email: u.email,
                                            name: u.name,
                                          }),
                                      })
                                    }
                                    className="px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-semibold inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <GoldenVerifiedBadge size="xs" />
                                    <span>Make Super Admin</span>
                                  </button>
                                )}
                              {isSuperAdmin && u.role === 'SUPER_ADMIN' && !isRootOwner && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmDialog({
                                      title: `Remove Super Admin role from ${u.name}?`,
                                      description:
                                        'Removes Super Admin privileges and revokes their Golden Verified Badge.',
                                      confirmLabel: 'Remove Super Admin',
                                      onConfirm: () => revokeSuperAdminRole(u.uid),
                                    })
                                  }
                                  className="px-2.5 py-1.5 rounded-lg border border-zinc-300 bg-white hover:bg-zinc-950 hover:text-white font-semibold cursor-pointer"
                                >
                                  Demote
                                </button>
                              )}
                              {u.role !== 'SUPER_ADMIN' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmDialog({
                                      title:
                                        u.status === 'suspended'
                                          ? `Reactivate ${u.name}?`
                                          : `Suspend ${u.name}?`,
                                      description:
                                        u.status === 'suspended'
                                          ? 'This restores the user’s access to the marketplace.'
                                          : 'Suspending this account immediately blocks login and listing privileges.',
                                      confirmLabel:
                                        u.status === 'suspended' ? 'Reactivate Account' : 'Suspend Account',
                                      onConfirm: () =>
                                        toggleUserSuspension(
                                          u.uid,
                                          u.status === 'suspended' ? 'active' : 'suspended'
                                        ),
                                    })
                                  }
                                  className={`px-2.5 py-1.5 rounded-lg font-semibold cursor-pointer ${
                                    u.status === 'suspended'
                                      ? 'bg-zinc-950 text-white'
                                      : 'border border-zinc-300 bg-white hover:bg-zinc-950 hover:text-white'
                                  }`}
                                >
                                  {u.status === 'suspended' ? 'Reactivate' : 'Suspend'}
                                </button>
                              )}
                              {!isRootOwner &&
                                u.uid !== firebaseUser?.uid &&
                                u.uid !== accountUser?.uid &&
                                (isSuperAdmin ||
                                  (hasPermission('manage_users') &&
                                    (u.role === 'BUYER' || u.role === 'DEALER'))) && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setConfirmDialog({
                                        title: `Delete ${u.name}?`,
                                        description:
                                          'Permanently removes this user profile from the KARVO user directory (and any linked dealer store or staff access).',
                                        confirmLabel: 'Delete User',
                                        onConfirm: () => deleteUserByAdmin(u.uid),
                                      })
                                    }
                                    aria-label={`Delete ${u.name}`}
                                    className="px-2.5 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-600 hover:text-white hover:border-red-600 font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>Delete</span>
                                  </button>
                                )}
                            </td>
                          </tr>
                        );
                      })}
                      {filteredUsers.length === 0 && (
                        <tr>
                          <td colSpan={5} className="px-4 py-8 text-center text-xs text-zinc-500">
                            No registered accounts match your current filter.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 3. DEALER MANAGEMENT */}
          {section === 'dealers' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold text-zinc-950">Dealer Management</h1>
                  <p className="text-xs text-zinc-600 mt-0.5">
                    Monitor verified dealerships, CAC registrations, rankings, and account status.
                  </p>
                </div>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={dealerSearch}
                    onChange={(e) => setDealerSearch(e.target.value)}
                    placeholder="Search dealer, CAC, city..."
                    className="h-9 pl-8 pr-3 rounded-xl border border-zinc-200 bg-white text-xs focus:outline-none focus:border-zinc-950"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredDealers.map((d) => {
                  const isSuspended = d.status === 'SUSPENDED';
                  return (
                    <div
                      key={d.id}
                      className="bg-white border border-zinc-200 rounded-2xl p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h2 className="text-base font-bold text-zinc-950">{d.name}</h2>
                            {d.verified && <BadgeCheck className="w-4 h-4 text-zinc-950" />}
                          </div>
                          <p className="text-xs text-zinc-500 mt-0.5">
                            {d.location} · <span className="font-mono">{d.cacNumber}</span>
                          </p>
                        </div>
                        <StatusChip
                          label={d.status ?? (d.verified ? 'VERIFIED' : 'PENDING')}
                          dark={d.verified && !isSuspended}
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-zinc-50 border border-zinc-100 text-xs">
                        <div>
                          <p className="text-zinc-500 text-[11px]">Rank</p>
                          <p className="font-mono font-bold">#{d.rank}</p>
                        </div>
                        <div>
                          <p className="text-zinc-500 text-[11px]">Closed Sales</p>
                          <p className="font-mono font-bold">{d.closedSales}</p>
                        </div>
                        <div>
                          <p className="text-zinc-500 text-[11px]">Rating</p>
                          <p className="font-mono font-bold">{d.rating.toFixed(1)}/5</p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-100">
                        <button
                          type="button"
                          onClick={() => openDealerProfile(d.id)}
                          className="px-3 py-1.5 rounded-lg border border-zinc-200 text-xs font-semibold hover:bg-zinc-50 cursor-pointer"
                        >
                          Open Storefront
                        </button>
                        {isSuperAdmin && (
                          <button
                            type="button"
                            onClick={() => {
                              const linkedApp = dealerVerifications.find((v) => v.dealerId === d.id);
                              if (linkedApp) {
                                setConfirmDialog({
                                  title: isSuspended
                                    ? `Reactivate ${d.name}?`
                                    : `Suspend ${d.name}?`,
                                  description: isSuspended
                                    ? 'Restores dealer verification and active listing privileges.'
                                    : 'Suspends this dealer and blocks new listings immediately.',
                                  confirmLabel: isSuspended ? 'Reactivate Dealer' : 'Suspend Dealer',
                                  onConfirm: () =>
                                    reviewDealerVerification(
                                      linkedApp.id,
                                      isSuspended ? 'VERIFIED' : 'SUSPENDED',
                                      isSuspended
                                        ? 'Reactivated by Super Admin'
                                        : 'Suspended by Super Admin from Dealer Directory'
                                    ),
                                });
                              }
                            }}
                            className="px-3 py-1.5 rounded-lg bg-zinc-950 text-white text-xs font-semibold cursor-pointer"
                          >
                            {isSuspended ? 'Reactivate' : 'Suspend Dealer'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. DEALER VERIFICATION CENTRE (SUPER_ADMIN EXCLUSIVE) */}
          {section === 'verification' && isSuperAdmin && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold text-zinc-950">
                    Dealer Verification Centre (Private KYC)
                  </h1>
                  <p className="text-xs text-zinc-600 mt-0.5">
                    Review Nigerian CAC, NIN (NIMC), FIRS TIN, SCUML, and showroom proof. Strictly
                    isolated from buyers, other dealers, and ordinary admins.
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    ['ALL', 'PENDING', 'UNDER_REVIEW', 'VERIFIED', 'REJECTED', 'SUSPENDED'] as const
                  ).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setKycFilter(st)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                        kycFilter === st
                          ? 'bg-zinc-950 text-white border-zinc-950'
                          : 'bg-white text-zinc-700 border-zinc-200'
                      }`}
                    >
                      {st.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-2xl divide-y divide-zinc-100 overflow-hidden">
                  {filteredKycs.length === 0 ? (
                    <p className="p-8 text-xs text-zinc-500 text-center">
                      No dealer applications match this filter.
                    </p>
                  ) : (
                    filteredKycs.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => void handleSelectKyc(v)}
                        className={`w-full p-4 text-left transition-colors cursor-pointer ${
                          activeKyc?.id === v.id ? 'bg-zinc-100' : 'hover:bg-zinc-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-zinc-950 truncate">
                            {v.dealershipName}
                          </span>
                          <StatusChip
                            label={v.status}
                            dark={v.status === 'PENDING' || v.status === 'VERIFIED'}
                          />
                        </div>
                        <p className="text-xs text-zinc-600 mt-1">
                          {v.cacNumber} ({v.cacType}) · {v.city}, {v.state}
                        </p>
                        <p className="text-[11px] font-mono text-zinc-400 mt-0.5">
                          Director: {v.directorName} · {formatRelativeDate(v.submittedAt)}
                        </p>
                      </button>
                    ))
                  )}
                </div>

                <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-2xl p-6 space-y-5">
                  {activeKyc ? (
                    <>
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-100 pb-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <h2 className="text-lg font-bold text-zinc-950">
                              {activeKyc.dealershipName}
                            </h2>
                            <StatusChip label={activeKyc.status} dark />
                          </div>
                          <p className="text-xs text-zinc-500 mt-1">
                            {activeKyc.email} · {activeKyc.phone}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleSelectKyc(activeKyc)}
                          disabled={kycDocsLoading}
                          className="h-9 px-3 rounded-xl bg-zinc-950 text-white text-xs font-semibold cursor-pointer"
                        >
                          {kycDocsLoading ? 'Loading Private Docs...' : 'Load Private KYC Docs'}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        {[
                          { label: 'CAC Registration', value: `${activeKyc.cacNumber} (${activeKyc.cacType})` },
                          { label: 'Director Legal Name', value: activeKyc.directorName },
                          { label: 'NIMC NIN', value: activeKyc.nin },
                          {
                            label: 'Government ID',
                            value: `${activeKyc.govIdType} ${activeKyc.govIdNumber ?? ''}`,
                          },
                          { label: 'FIRS TIN', value: activeKyc.tin || 'Not provided' },
                          { label: 'SCUML / EFCC', value: activeKyc.scumlNumber || 'Attested' },
                          {
                            label: 'Showroom Address',
                            value: `${activeKyc.showroomAddress}, ${activeKyc.city}, ${activeKyc.state}`,
                          },
                        ].map((row) => (
                          <div
                            key={row.label}
                            className="p-3 rounded-xl bg-zinc-50 border border-zinc-100"
                          >
                            <p className="text-[11px] text-zinc-500">{row.label}</p>
                            <p className="font-mono font-semibold text-zinc-950 mt-0.5 break-all">
                              {row.value}
                            </p>
                          </div>
                        ))}
                      </div>

                      {/* Private Documents Preview */}
                      <div className="space-y-2">
                        <p className="text-xs font-bold text-zinc-900">
                          Submitted Identification & Business Documents
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          {(
                            kycDocsMap[activeKyc.id] ??
                            activeKyc.documents ??
                            [
                              activeKyc.cacDocName && {
                                id: 'meta-cac',
                                ownerUid: activeKyc.ownerUid,
                                docCategory: 'CAC_CERTIFICATE' as const,
                                fileName: activeKyc.cacDocName,
                                mimeType: 'application/pdf',
                                uploadedAt: activeKyc.submittedAt,
                              },
                              activeKyc.govIdDocName && {
                                id: 'meta-id',
                                ownerUid: activeKyc.ownerUid,
                                docCategory: 'DIRECTOR_GOV_ID' as const,
                                fileName: activeKyc.govIdDocName,
                                mimeType: 'image/jpeg',
                                uploadedAt: activeKyc.submittedAt,
                              },
                              activeKyc.utilityDocName && {
                                id: 'meta-util',
                                ownerUid: activeKyc.ownerUid,
                                docCategory: 'SHOWROOM_UTILITY' as const,
                                fileName: activeKyc.utilityDocName,
                                mimeType: 'application/pdf',
                                uploadedAt: activeKyc.submittedAt,
                              },
                            ].filter(Boolean) as PrivateKycDocument[]
                          ).map((docItem) => (
                            <button
                              key={docItem.id}
                              type="button"
                              onClick={() => setPreviewDoc(docItem)}
                              className="p-3 rounded-xl border border-zinc-200 bg-white hover:border-zinc-950 text-left cursor-pointer"
                            >
                              <p className="text-[10px] font-mono uppercase text-zinc-500">
                                {docItem.docCategory.replace(/_/g, ' ')}
                              </p>
                              <p className="text-xs font-semibold text-zinc-950 truncate mt-1">
                                {docItem.fileName}
                              </p>
                              <span className="mt-1 inline-block text-[11px] font-medium text-zinc-700 underline">
                                Open Document
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Review Decision Controls */}
                      <div className="space-y-3 pt-3 border-t border-zinc-100">
                        <div>
                          <label className="block text-xs font-semibold text-zinc-800 mb-1">
                            Verification Note / Rejection Reason
                          </label>
                          <input
                            type="text"
                            value={kycDecisionNote}
                            onChange={(e) => setKycDecisionNote(e.target.value)}
                            placeholder="Enter verification note or rejection reason..."
                            className="w-full h-10 px-3 rounded-xl border border-zinc-200 text-xs focus:outline-none focus:border-zinc-950"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-zinc-800 mb-1">
                            Request Additional Documentation (Optional)
                          </label>
                          <input
                            type="text"
                            value={kycAdditionalDocsInput}
                            onChange={(e) => setKycAdditionalDocsInput(e.target.value)}
                            placeholder="e.g. Updated CAC Status Report or EFCC SCUML certificate"
                            className="w-full h-10 px-3 rounded-xl border border-zinc-200 text-xs focus:outline-none focus:border-zinc-950"
                          />
                        </div>

                        <div className="flex flex-wrap gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() =>
                              void reviewDealerVerification(
                                activeKyc.id,
                                'VERIFIED',
                                kycDecisionNote || 'Nigerian CAC, NIN, and showroom verified.'
                              )
                            }
                            className="h-9 px-3.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold cursor-pointer"
                          >
                            Approve & Verify Dealer
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void reviewDealerVerification(
                                activeKyc.id,
                                'UNDER_REVIEW',
                                kycDecisionNote || 'Additional documentation requested.',
                                kycAdditionalDocsInput || 'Please provide updated CAC & Utility Proof.'
                              )
                            }
                            className="h-9 px-3.5 rounded-xl border border-zinc-300 bg-white hover:bg-zinc-100 text-zinc-900 text-xs font-semibold cursor-pointer"
                          >
                            Request More Docs
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDialog({
                                title: `Reject ${activeKyc.dealershipName}?`,
                                description:
                                  'Rejecting this application prevents the dealer from listing cars.',
                                confirmLabel: 'Reject Application',
                                onConfirm: () =>
                                  reviewDealerVerification(
                                    activeKyc.id,
                                    'REJECTED',
                                    kycDecisionNote || 'KYC documentation failed compliance check.'
                                  ),
                              })
                            }
                            className="h-9 px-3.5 rounded-xl border border-zinc-300 bg-white hover:bg-zinc-100 text-zinc-900 text-xs font-semibold cursor-pointer"
                          >
                            Reject
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDialog({
                                title: `Suspend ${activeKyc.dealershipName}?`,
                                description:
                                  'Suspending revokes dealer verification and listing access immediately.',
                                confirmLabel: 'Suspend Dealer',
                                onConfirm: () =>
                                  reviewDealerVerification(
                                    activeKyc.id,
                                    'SUSPENDED',
                                    kycDecisionNote || 'Dealer account suspended by Super Admin.'
                                  ),
                              })
                            }
                            className="h-9 px-3.5 rounded-xl border border-zinc-950 text-zinc-950 hover:bg-zinc-950 hover:text-white text-xs font-semibold cursor-pointer"
                          >
                            Suspend
                          </button>
                        </div>
                      </div>

                      {/* Verification History */}
                      {activeKyc.history && activeKyc.history.length > 0 && (
                        <div className="pt-3 border-t border-zinc-100">
                          <p className="text-xs font-bold text-zinc-900 mb-2">Verification History</p>
                          <div className="space-y-2">
                            {activeKyc.history.map((h, idx) => (
                              <div
                                key={`${h.timestamp}-${idx}`}
                                className="p-2.5 rounded-xl bg-zinc-50 border border-zinc-100 text-xs"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <StatusChip label={h.status} />
                                  <span className="font-mono text-[11px] text-zinc-400">
                                    {formatRelativeDate(h.timestamp)}
                                  </span>
                                </div>
                                <p className="mt-1 text-zinc-800">{h.note}</p>
                                <p className="text-[11px] font-mono text-zinc-500">{h.actorEmail}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="text-xs text-zinc-500 text-center py-12">
                      Select an application to review private KYC records.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 5. VEHICLE MODERATION */}
          {section === 'vehicles' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold text-zinc-950">Dealer Vehicle Moderation</h1>
                  <p className="text-xs text-zinc-600 mt-0.5">
                    Review dealer-uploaded photos, specifications, prices, and VINs. Pre-approval
                    policy:{' '}
                    <span className="font-mono font-semibold text-zinc-950">
                      {platformSettings.requireListingApproval ? 'REQUIRED' : 'AUTO-APPROVED'}
                    </span>
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      'ALL',
                      'PENDING_REVIEW',
                      'APPROVED',
                      'NEEDS_CORRECTION',
                      'REJECTED',
                      'SUSPENDED',
                    ] as const
                  ).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setVehicleFilter(st)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                        vehicleFilter === st
                          ? 'bg-zinc-950 text-white border-zinc-950'
                          : 'bg-white text-zinc-700 border-zinc-200'
                      }`}
                    >
                      {st.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-2xl divide-y divide-zinc-100 max-h-[680px] overflow-y-auto">
                  {filteredVehicles.map((car) => (
                    <button
                      key={car.id}
                      type="button"
                      onClick={() => {
                        setSelectedVehicleId(car.id);
                        setVehicleSlideIdx(0);
                        setVehicleModReason(car.moderationReason ?? '');
                      }}
                      className={`w-full p-3.5 text-left flex items-center gap-3 cursor-pointer ${
                        activeVehicle?.id === car.id ? 'bg-zinc-100' : 'hover:bg-zinc-50'
                      }`}
                    >
                      <div className="w-20 aspect-[4/3] rounded-lg overflow-hidden bg-zinc-100 shrink-0">
                        <VehicleVisual
                          slide={car.media[0]}
                          title={car.model}
                          bodyType={car.bodyType}
                          colorHex={car.exteriorHex}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-zinc-950 truncate">
                            {car.year} {car.make} {car.model}
                          </span>
                          <StatusChip
                            label={car.moderationStatus ?? 'APPROVED'}
                            dark={car.moderationStatus === 'PENDING_REVIEW'}
                          />
                        </div>
                        <p className="text-xs font-mono font-semibold text-zinc-800 mt-0.5">
                          {formatNaira(car.priceNgn)}
                        </p>
                        <p className="text-[11px] text-zinc-500 truncate">
                          {dealers.find((d) => d.id === car.dealerId)?.name ?? car.dealerId} ·{' '}
                          {car.city}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>

                <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-2xl p-6 space-y-5">
                  {activeVehicle ? (
                    <>
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h2 className="text-lg font-bold text-zinc-950">
                              {activeVehicle.year} {activeVehicle.make} {activeVehicle.model}{' '}
                              {activeVehicle.trim}
                            </h2>
                            <StatusChip
                              label={activeVehicle.moderationStatus ?? 'APPROVED'}
                              dark
                            />
                          </div>
                          <p className="text-xs text-zinc-500 mt-0.5">
                            VIN: <span className="font-mono">{activeVehicle.vin}</span> ·{' '}
                            {formatMileage(activeVehicle.mileageKm)} · {activeVehicle.location}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => openCarDetail(activeVehicle.id)}
                          className="px-3 py-1.5 rounded-lg border border-zinc-200 text-xs font-semibold hover:bg-zinc-50 cursor-pointer"
                        >
                          View Public Page
                        </button>
                      </div>

                      {/* Media Gallery Viewer */}
                      <div className="space-y-2">
                        <div className="aspect-[16/9] rounded-xl overflow-hidden bg-zinc-100 border border-zinc-200">
                          <VehicleVisual
                            slide={
                              activeVehicle.media[
                                Math.min(vehicleSlideIdx, Math.max(activeVehicle.media.length - 1, 0))
                              ]
                            }
                            title={`${activeVehicle.year} ${activeVehicle.make} ${activeVehicle.model}`}
                            bodyType={activeVehicle.bodyType}
                            colorHex={activeVehicle.exteriorHex}
                          />
                        </div>
                        {activeVehicle.media.length > 1 && (
                          <div className="flex gap-2 overflow-x-auto pb-1">
                            {activeVehicle.media.map((m, idx) => (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => setVehicleSlideIdx(idx)}
                                className={`w-16 h-12 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                                  vehicleSlideIdx === idx ? 'border-zinc-950' : 'border-zinc-200'
                                }`}
                              >
                                <VehicleVisual
                                  slide={m}
                                  title={m.label}
                                  bodyType={activeVehicle.bodyType}
                                  colorHex={activeVehicle.exteriorHex}
                                />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                        <div className="p-2.5 rounded-xl bg-zinc-50 border border-zinc-100">
                          <p className="text-zinc-500">Asking Price</p>
                          <p className="font-mono font-bold text-zinc-950">
                            {formatNaira(activeVehicle.priceNgn)}
                          </p>
                        </div>
                        <div className="p-2.5 rounded-xl bg-zinc-50 border border-zinc-100">
                          <p className="text-zinc-500">Specs</p>
                          <p className="font-semibold text-zinc-950">
                            {activeVehicle.transmission} · {activeVehicle.fuelType}
                          </p>
                        </div>
                        <div className="p-2.5 rounded-xl bg-zinc-50 border border-zinc-100">
                          <p className="text-zinc-500">Dealer</p>
                          <p className="font-semibold text-zinc-950 truncate">
                            {dealers.find((d) => d.id === activeVehicle.dealerId)?.name ??
                              activeVehicle.dealerId}
                          </p>
                        </div>
                      </div>

                      <p className="text-xs text-zinc-700 leading-relaxed bg-zinc-50 p-3 rounded-xl border border-zinc-100">
                        {activeVehicle.description}
                      </p>

                      <div className="space-y-3 pt-2 border-t border-zinc-100">
                        <input
                          type="text"
                          value={vehicleModReason}
                          onChange={(e) => setVehicleModReason(e.target.value)}
                          placeholder="Reason for rejection, correction request, or suspension..."
                          className="w-full h-10 px-3 rounded-xl border border-zinc-200 text-xs focus:outline-none focus:border-zinc-950"
                        />

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              void moderateVehicleListing(activeVehicle.id, 'APPROVED', vehicleModReason)
                            }
                            className="h-9 px-3.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold cursor-pointer"
                          >
                            Approve Listing
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void moderateVehicleListing(
                                activeVehicle.id,
                                'NEEDS_CORRECTION',
                                vehicleModReason || 'Please update photos/specifications and resubmit.'
                              )
                            }
                            className="h-9 px-3.5 rounded-xl border border-zinc-300 bg-white hover:bg-zinc-100 text-xs font-semibold cursor-pointer"
                          >
                            Request Corrections
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDialog({
                                title: `Reject ${activeVehicle.year} ${activeVehicle.model}?`,
                                description:
                                  'This removes the vehicle from public marketplace visibility.',
                                confirmLabel: 'Reject Vehicle',
                                onConfirm: () =>
                                  moderateVehicleListing(
                                    activeVehicle.id,
                                    'REJECTED',
                                    vehicleModReason || 'Listing violates marketplace verification standards.'
                                  ),
                              })
                            }
                            className="h-9 px-3.5 rounded-xl border border-zinc-300 bg-white hover:bg-zinc-100 text-xs font-semibold cursor-pointer"
                          >
                            Reject
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDialog({
                                title: `Suspend suspicious listing?`,
                                description:
                                  'Suspends listing immediately from all buyers and search results.',
                                confirmLabel: 'Suspend Listing',
                                onConfirm: () =>
                                  moderateVehicleListing(
                                    activeVehicle.id,
                                    'SUSPENDED',
                                    vehicleModReason || 'Suspended pending compliance verification.'
                                  ),
                              })
                            }
                            className="h-9 px-3.5 rounded-xl border border-zinc-950 text-zinc-950 hover:bg-zinc-950 hover:text-white text-xs font-semibold cursor-pointer"
                          >
                            Suspend
                          </button>
                          {isSuperAdmin && (
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDialog({
                                  title: 'Permanently delete vehicle listing?',
                                  description: 'This permanently deletes the listing record.',
                                  confirmLabel: 'Delete Permanently',
                                  onConfirm: () => deleteListing(activeVehicle.id),
                                })
                              }
                              className="h-9 px-3 rounded-xl border border-zinc-200 text-zinc-600 hover:bg-zinc-950 hover:text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Remove</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-zinc-500 text-center py-12">No vehicles available.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 6. BUYER UPLOAD REVIEW */}
          {section === 'uploads' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold text-zinc-950">Buyer Upload Moderation</h1>
                  <p className="text-xs text-zinc-600 mt-0.5">
                    Review buyer-submitted community images, chat files, and profile uploads for
                    copyright, fraud, or policy violations.
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(['ALL', 'PENDING', 'APPROVED', 'FLAGGED', 'REJECTED', 'REMOVED'] as const).map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setUploadFilter(st)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                          uploadFilter === st
                            ? 'bg-zinc-950 text-white border-zinc-950'
                            : 'bg-white text-zinc-700 border-zinc-200'
                        }`}
                      >
                        {st}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-2xl divide-y divide-zinc-100 max-h-[560px] overflow-y-auto">
                  {filteredUploads.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        setSelectedUploadId(u.id);
                        setUploadModReason(u.moderationReason ?? '');
                      }}
                      className={`w-full p-4 text-left flex items-center gap-3 cursor-pointer ${
                        activeUpload?.id === u.id ? 'bg-zinc-100' : 'hover:bg-zinc-50'
                      }`}
                    >
                      <div className="w-16 h-12 rounded-lg bg-zinc-100 border border-zinc-200 overflow-hidden shrink-0 flex items-center justify-center">
                        {u.fileUrl ? (
                          <img
                            src={u.fileUrl}
                            alt={u.fileName}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ImageIcon className="w-4 h-4 text-zinc-400" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-zinc-950 truncate">{u.title}</span>
                          <StatusChip
                            label={u.moderationStatus}
                            dark={u.moderationStatus === 'PENDING' || u.moderationStatus === 'FLAGGED'}
                          />
                        </div>
                        <p className="text-[11px] text-zinc-600 truncate mt-0.5">
                          {u.uploaderName} · {u.source.replace('_', ' ')}
                        </p>
                        <p className="text-[10px] font-mono text-zinc-400 truncate">
                          {u.fileName} · {formatRelativeDate(u.createdAt)}
                        </p>
                      </div>
                    </button>
                  ))}
                  {filteredUploads.length === 0 && (
                    <p className="p-8 text-xs text-zinc-500 text-center">
                      No buyer uploads match this filter.
                    </p>
                  )}
                </div>

                <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-2xl p-6 space-y-4">
                  {activeUpload ? (
                    <>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h2 className="text-base font-bold text-zinc-950">{activeUpload.title}</h2>
                          <p className="text-xs text-zinc-500 mt-0.5">
                            Uploaded by <strong>{activeUpload.uploaderName}</strong> (
                            {activeUpload.source.replace('_', ' ')}) ·{' '}
                            <span className="font-mono">{activeUpload.fileName}</span>
                          </p>
                        </div>
                        <StatusChip label={activeUpload.moderationStatus} dark />
                      </div>

                      <div className="aspect-[16/9] rounded-xl overflow-hidden bg-zinc-100 border border-zinc-200 flex items-center justify-center">
                        {activeUpload.fileUrl ? (
                          <img
                            src={activeUpload.fileUrl}
                            alt={activeUpload.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <p className="text-xs text-zinc-500">Document file: {activeUpload.fileName}</p>
                        )}
                      </div>

                      <div className="space-y-3 pt-2 border-t border-zinc-100">
                        <input
                          type="text"
                          value={uploadModReason}
                          onChange={(e) => setUploadModReason(e.target.value)}
                          placeholder="Record decision reason (required for flag, reject, or removal)..."
                          className="w-full h-10 px-3 rounded-xl border border-zinc-200 text-xs focus:outline-none focus:border-zinc-950"
                        />
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              void moderateBuyerUpload(
                                activeUpload.id,
                                'APPROVED',
                                uploadModReason || 'Verified compliant user upload.'
                              )
                            }
                            className="h-9 px-3.5 rounded-xl bg-zinc-950 text-white text-xs font-semibold cursor-pointer"
                          >
                            Approve Upload
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void moderateBuyerUpload(
                                activeUpload.id,
                                'FLAGGED',
                                uploadModReason || 'Flagged for secondary compliance review.'
                              )
                            }
                            className="h-9 px-3.5 rounded-xl border border-zinc-300 bg-white hover:bg-zinc-100 text-xs font-semibold cursor-pointer"
                          >
                            Flag
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDialog({
                                title: 'Reject buyer upload?',
                                description: 'Marks this upload as rejected and records your reason.',
                                confirmLabel: 'Reject Upload',
                                onConfirm: () =>
                                  moderateBuyerUpload(
                                    activeUpload.id,
                                    'REJECTED',
                                    uploadModReason || 'Rejected due to policy or copyright mismatch.'
                                  ),
                              })
                            }
                            className="h-9 px-3.5 rounded-xl border border-zinc-300 bg-white hover:bg-zinc-100 text-xs font-semibold cursor-pointer"
                          >
                            Reject
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDialog({
                                title: 'Remove inappropriate buyer upload?',
                                description:
                                  'Marks this file removed from platform policies and logs the action.',
                                confirmLabel: 'Remove Upload',
                                onConfirm: () =>
                                  moderateBuyerUpload(
                                    activeUpload.id,
                                    'REMOVED',
                                    uploadModReason || 'Removed for violating KARVO upload policies.'
                                  ),
                              })
                            }
                            className="h-9 px-3.5 rounded-xl border border-zinc-950 text-zinc-950 hover:bg-zinc-950 hover:text-white text-xs font-semibold cursor-pointer"
                          >
                            Remove Upload
                          </button>
                        </div>
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-zinc-500 text-center py-12">
                      Select an upload to review.
                    </p>
                  )}
                </div>
              </div>

              {/* Buyer Community Posts Quick Review */}
              <div className="bg-white border border-zinc-200 rounded-2xl p-5">
                <h2 className="text-sm font-bold text-zinc-950 mb-3">
                  Buyer Community Posts (Policy Check)
                </h2>
                <div className="divide-y divide-zinc-100">
                  {posts
                    .filter((p) => p.authorRole === 'Buyer')
                    .slice(0, 6)
                    .map((p) => (
                      <div
                        key={p.id}
                        className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-zinc-950 truncate">{p.title}</p>
                          <p className="text-zinc-500 truncate">
                            {p.authorName} · {p.category} · {formatRelativeDate(p.createdAt)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDialog({
                              title: `Remove community post "${p.title}"?`,
                              description: 'Removes this buyer post from the community feed.',
                              confirmLabel: 'Remove Post',
                              onConfirm: () =>
                                deleteCommunityPostByAdmin(
                                  p.id,
                                  uploadModReason || 'Removed by upload moderation team'
                                ),
                            })
                          }
                          className="px-3 py-1.5 rounded-lg border border-zinc-300 hover:bg-zinc-950 hover:text-white font-semibold self-start sm:self-auto cursor-pointer"
                        >
                          Remove Post
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}

          {/* 7. CHAT MONITORING & OVERSIGHT */}
          {section === 'chats' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold text-zinc-950">
                    Silent Chat Monitoring & Oversight
                  </h1>
                  <p className="text-xs text-zinc-600 mt-0.5">
                    Inspect private buyer–dealer threads silently without appearing as a participant.
                    Every access is recorded in the immutable Audit Log.
                  </p>
                </div>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={chatSearch}
                    onChange={(e) => setChatSearch(e.target.value)}
                    placeholder="Filter buyer, dealer, or car..."
                    className="h-9 pl-8 pr-3 rounded-xl border border-zinc-200 bg-white text-xs focus:outline-none focus:border-zinc-950"
                  />
                </div>
              </div>

              <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[540px]">
                <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-zinc-200 divide-y divide-zinc-100 max-h-[600px] overflow-y-auto">
                  {filteredMonitorThreads.map((t) => {
                    const car = listings.find((l) => l.id === t.listingId);
                    const dealer = dealers.find((d) => d.id === t.dealerId);
                    const hasAccepted = t.messages.some((m) => m.offerStatus === 'accepted');
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => void handleSelectMonitorThread(t.id)}
                        className={`w-full p-4 text-left cursor-pointer ${
                          activeMonitorThread?.id === t.id ? 'bg-zinc-100' : 'hover:bg-zinc-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-zinc-950 truncate">
                            {t.buyerName} ↔ {dealer?.name ?? 'Dealer'}
                          </span>
                          {hasAccepted && <StatusChip label="OFFER ACCEPTED" dark />}
                        </div>
                        <p className="text-xs text-zinc-600 mt-1 truncate">
                          {car ? `${car.year} ${car.make} ${car.model}` : t.listingId}
                        </p>
                        <p className="text-[11px] font-mono text-zinc-400 mt-0.5">
                          {t.messages.length} msgs · {formatRelativeDate(t.updatedAt)}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="lg:col-span-8 flex flex-col">
                  {activeMonitorThread ? (
                    <>
                      <div className="p-4 border-b border-zinc-200 bg-zinc-50 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <Eye className="w-4 h-4 text-zinc-950" />
                            <h2 className="text-sm font-bold text-zinc-950">
                              Silent Inspection: {activeMonitorThread.buyerName} ↔{' '}
                              {dealers.find((d) => d.id === activeMonitorThread.dealerId)?.name ??
                                'Dealer'}
                            </h2>
                          </div>
                          <p className="text-[11px] text-zinc-500 mt-0.5">
                            Silent mode active — Super Admin is invisible to participants; access
                            logged in audit trail.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSupportThreadId(activeMonitorThread.id);
                            setSection('support');
                          }}
                          className="h-8 px-3 rounded-lg bg-zinc-950 text-white text-xs font-semibold cursor-pointer"
                        >
                          Open in Support Desk
                        </button>
                      </div>

                      <div className="flex-1 p-4 sm:p-5 space-y-3 max-h-[460px] overflow-y-auto bg-white">
                        {activeMonitorThread.messages.map((m) => (
                          <div
                            key={m.id}
                            className="p-3.5 rounded-xl border border-zinc-200 bg-zinc-50/70 text-xs space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-zinc-950">
                                {m.senderName}{' '}
                                <span className="font-mono font-normal text-zinc-500 uppercase">
                                  ({m.senderRole})
                                </span>
                              </span>
                              <span className="font-mono text-[11px] text-zinc-400">
                                {formatRelativeDate(m.timestamp)}
                              </span>
                            </div>
                            <p className="text-zinc-800 leading-relaxed">{m.text}</p>
                            {m.offerAmountNgn && (
                              <div className="pt-1 flex items-center gap-2">
                                <StatusChip
                                  label={`Offer ${formatNaira(m.offerAmountNgn)} · ${
                                    m.offerStatus ?? 'pending'
                                  }`}
                                  dark={m.offerStatus === 'accepted'}
                                />
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="flex-1 flex items-center justify-center p-10 text-xs text-zinc-500">
                      Select a conversation to inspect silently.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 8. SUPPORT & AGENT MANAGEMENT */}
          {section === 'support' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold text-zinc-950">
                    Support & Dealer Unavailability Control
                  </h1>
                  <p className="text-xs text-zinc-600 mt-0.5">
                    Assign support agents, take over escalated chats, and reply visibly as KARVO
                    Support when dealers are unavailable.
                  </p>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSupportFilter('unresolved')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                      supportFilter === 'unresolved'
                        ? 'bg-zinc-950 text-white border-zinc-950'
                        : 'bg-white text-zinc-700 border-zinc-200'
                    }`}
                  >
                    Unresolved / Escalated
                  </button>
                  <button
                    type="button"
                    onClick={() => setSupportFilter('all')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                      supportFilter === 'all'
                        ? 'bg-zinc-950 text-white border-zinc-950'
                        : 'bg-white text-zinc-700 border-zinc-200'
                    }`}
                  >
                    All Conversations
                  </button>
                </div>
              </div>

              <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[540px]">
                <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-zinc-200 divide-y divide-zinc-100 max-h-[600px] overflow-y-auto">
                  {supportQueueThreads.length === 0 ? (
                    <p className="p-8 text-xs text-zinc-500 text-center">
                      No unresolved support requests. Switch to &ldquo;All Conversations&rdquo; to
                      escalate any thread.
                    </p>
                  ) : (
                    supportQueueThreads.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedSupportThreadId(t.id)}
                        className={`w-full p-4 text-left cursor-pointer ${
                          activeSupportThread?.id === t.id ? 'bg-zinc-100' : 'hover:bg-zinc-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-zinc-950 truncate">
                            {t.buyerName}
                          </span>
                          <StatusChip
                            label={t.supportStatus && t.supportStatus !== 'none' ? t.supportStatus : 'open'}
                            dark={t.dealerUnavailable}
                          />
                        </div>
                        <p className="text-[11px] text-zinc-600 mt-1 truncate">
                          Dealer: {dealers.find((d) => d.id === t.dealerId)?.name ?? t.dealerId}
                        </p>
                        {t.assignedAgentName && (
                          <p className="text-[11px] font-mono text-zinc-800 mt-0.5">
                            Agent: {t.assignedAgentName}
                          </p>
                        )}
                      </button>
                    ))
                  )}
                </div>

                <div className="lg:col-span-8 flex flex-col">
                  {activeSupportThread ? (
                    <>
                      <div className="p-4 border-b border-zinc-200 bg-zinc-50 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h2 className="text-sm font-bold text-zinc-950">
                              {activeSupportThread.buyerName} ↔{' '}
                              {dealers.find((d) => d.id === activeSupportThread.dealerId)?.name ??
                                'Dealer'}
                            </h2>
                            <p className="text-[11px] text-zinc-500">
                              Status: <strong>{activeSupportThread.supportStatus ?? 'none'}</strong>{' '}
                              · Dealer Unavailable:{' '}
                              <strong>{activeSupportThread.dealerUnavailable ? 'YES' : 'NO'}</strong>
                            </p>
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                void markDealerUnavailable(
                                  activeSupportThread.id,
                                  !activeSupportThread.dealerUnavailable
                                )
                              }
                              className="h-8 px-2.5 rounded-lg border border-zinc-300 bg-white hover:bg-zinc-100 text-[11px] font-semibold cursor-pointer"
                            >
                              {activeSupportThread.dealerUnavailable
                                ? 'Clear Unavailable'
                                : 'Flag Dealer Unavailable'}
                            </button>
                            {isSuperAdmin && (
                              <button
                                type="button"
                                onClick={() => void takeOverSupportChat(activeSupportThread.id)}
                                className="h-8 px-2.5 rounded-lg bg-zinc-950 text-white text-[11px] font-semibold cursor-pointer"
                              >
                                Take Over Chat
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => void resolveSupportChat(activeSupportThread.id)}
                              className="h-8 px-2.5 rounded-lg border border-zinc-950 text-zinc-950 hover:bg-zinc-950 hover:text-white text-[11px] font-semibold cursor-pointer"
                            >
                              Mark Resolved
                            </button>
                          </div>
                        </div>

                        {isAdminOrAbove && (
                          <div className="flex flex-wrap items-center gap-2">
                            <select
                              value={assignAgentUid}
                              onChange={(e) => setAssignAgentUid(e.target.value)}
                              className="h-8 px-2.5 rounded-lg border border-zinc-200 bg-white text-xs flex-1 min-w-[180px]"
                            >
                              <option value="">Select Support Agent / Staff to Assign...</option>
                              {activeAgents.map((a) => (
                                <option key={a.uid} value={a.uid}>
                                  {a.name} ({a.role})
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              disabled={!assignAgentUid}
                              onClick={() => {
                                const target = activeAgents.find((a) => a.uid === assignAgentUid);
                                if (target) {
                                  void assignSupportAgent(
                                    activeSupportThread.id,
                                    target.uid,
                                    target.name
                                  );
                                }
                              }}
                              className="h-8 px-3 rounded-lg bg-zinc-950 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
                            >
                              Assign / Reassign
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="flex-1 p-4 space-y-3 max-h-[340px] overflow-y-auto bg-white">
                        {activeSupportThread.messages.map((m) => (
                          <div
                            key={m.id}
                            className={`p-3 rounded-xl text-xs ${
                              m.isKarvoSupport
                                ? 'bg-zinc-950 text-white'
                                : 'bg-zinc-50 border border-zinc-200 text-zinc-900'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="font-bold">
                                {m.isKarvoSupport ? 'KARVO Support · ' : ''}
                                {m.senderName}
                              </span>
                              <span className="font-mono text-[10px] opacity-70">
                                {formatRelativeDate(m.timestamp)}
                              </span>
                            </div>
                            <p>{m.text}</p>
                          </div>
                        ))}
                      </div>

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!supportReplyText.trim()) return;
                          void sendKarvoSupportReply(activeSupportThread.id, supportReplyText);
                          setSupportReplyText('');
                        }}
                        className="p-3 border-t border-zinc-200 bg-zinc-50 flex items-center gap-2"
                      >
                        <input
                          type="text"
                          value={supportReplyText}
                          onChange={(e) => setSupportReplyText(e.target.value)}
                          placeholder="Reply directly to buyer as KARVO Support..."
                          className="flex-1 h-10 px-3 rounded-xl border border-zinc-200 bg-white text-xs focus:outline-none focus:border-zinc-950"
                        />
                        <button
                          type="submit"
                          disabled={!supportReplyText.trim()}
                          className="h-10 px-4 rounded-xl bg-zinc-950 hover:bg-zinc-800 disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Send as KARVO Support</span>
                        </button>
                      </form>
                    </>
                  ) : (
                    <div className="flex-1 flex items-center justify-center p-10 text-xs text-zinc-500">
                      Select a support conversation to manage or reply.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 9. OFFERS & TRANSACTIONS */}
          {section === 'offers' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold text-zinc-950">Offers & Transaction Oversight</h1>
                  <p className="text-xs text-zinc-600 mt-0.5">
                    Central monitoring of vehicle offers. Accepted offers notify Super Admin and
                    remain &ldquo;Negotiation Only&rdquo; — never marked auto-sold or paid.
                  </p>
                </div>
                <div className="flex gap-1.5">
                  {(['ALL', 'PENDING', 'ACCEPTED', 'REJECTED'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setOfferFilter(st)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                        offerFilter === st
                          ? 'bg-zinc-950 text-white border-zinc-950'
                          : 'bg-white text-zinc-700 border-zinc-200'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-600 font-semibold">
                      <tr>
                        <th className="px-4 py-3">Vehicle</th>
                        <th className="px-4 py-3">Buyer</th>
                        <th className="px-4 py-3">Dealer</th>
                        <th className="px-4 py-3">Offer Amount</th>
                        <th className="px-4 py-3">Offer Status</th>
                        <th className="px-4 py-3">Settlement Policy</th>
                        <th className="px-4 py-3">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {filteredOffers.map((o) => (
                        <tr key={o.id} className="hover:bg-zinc-50/70">
                          <td className="px-4 py-3 font-semibold text-zinc-950">
                            {o.vehicleTitle}
                          </td>
                          <td className="px-4 py-3">{o.buyerName}</td>
                          <td className="px-4 py-3">{o.dealerName}</td>
                          <td className="px-4 py-3 font-mono font-bold text-zinc-950">
                            {formatNaira(o.offerAmountNgn)}
                            <span className="block text-[10px] font-normal text-zinc-500">
                              Ask: {formatNaira(o.askingPriceNgn)}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <StatusChip label={o.status} dark={o.status === 'ACCEPTED'} />
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-[11px] font-mono text-zinc-600">
                              Negotiation Only (Manual Sale)
                            </span>
                          </td>
                          <td className="px-4 py-3 font-mono text-zinc-500">
                            {formatRelativeDate(o.acceptedAt ?? o.updatedAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 10. NOTIFICATIONS */}
          {section === 'notifications' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold text-zinc-950">Administrative Notifications</h1>
                  <p className="text-xs text-zinc-600 mt-0.5">
                    Real-time alerts for accepted offers, KYC submissions, flagged uploads, and
                    support escalations.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={notifFilter}
                    onChange={(e) => setNotifFilter(e.target.value)}
                    className="h-9 px-3 rounded-xl border border-zinc-200 bg-white text-xs"
                  >
                    <option value="ALL">All Types</option>
                    <option value="OFFER_ACCEPTED">Offer Accepted</option>
                    <option value="DEALER_KYC_SUBMITTED">Dealer KYC</option>
                    <option value="LISTING_PENDING_REVIEW">Vehicle Review</option>
                    <option value="BUYER_UPLOAD_FLAGGED">Buyer Uploads</option>
                    <option value="SUPPORT_ESCALATION">Support Escalation</option>
                    <option value="LISTING_REPORT">Listing Reports</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => void markAllAdminNotificationsRead()}
                    className="h-9 px-3.5 rounded-xl bg-zinc-950 text-white text-xs font-semibold cursor-pointer"
                  >
                    Mark All Read
                  </button>
                </div>
              </div>

              <div className="bg-white border border-zinc-200 rounded-2xl divide-y divide-zinc-100">
                {filteredNotifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      !n.read ? 'bg-zinc-50' : ''
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <StatusChip label={n.type} dark={!n.read} />
                        <span className="text-[11px] font-mono text-zinc-400">
                          {formatRelativeDate(n.createdAt)}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-zinc-950">{n.title}</p>
                      <p className="text-xs text-zinc-600">{n.message}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {!n.read && (
                        <button
                          type="button"
                          onClick={() => void markAdminNotificationRead(n.id)}
                          className="h-8 px-3 rounded-lg border border-zinc-300 bg-white text-xs font-semibold cursor-pointer"
                        >
                          Mark Read
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          if (n.type === 'OFFER_ACCEPTED') setSection('offers');
                          else if (n.type === 'DEALER_KYC_SUBMITTED' && isSuperAdmin)
                            setSection('verification');
                          else if (n.type === 'LISTING_PENDING_REVIEW') setSection('vehicles');
                          else if (n.type === 'BUYER_UPLOAD_FLAGGED') setSection('uploads');
                          else if (n.type === 'SUPPORT_ESCALATION') setSection('support');
                          else setSection('reports');
                        }}
                        className="h-8 px-3 rounded-lg bg-zinc-950 text-white text-xs font-semibold cursor-pointer"
                      >
                        Inspect
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 11. REPORTS & ANALYTICS */}
          {section === 'reports' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-xl font-bold text-zinc-950">Reports & Platform Analytics</h1>
                <p className="text-xs text-zinc-600 mt-0.5">
                  Marketplace inventory metrics, offer volume, and user-submitted listing reports.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3">
                  <h2 className="text-sm font-bold text-zinc-950">Inventory by City</h2>
                  {cityCounts.map(([cityName, count]) => (
                    <div key={cityName} className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="font-medium text-zinc-800">{cityName}</span>
                        <span className="font-mono font-bold">{count} cars</span>
                      </div>
                      <div className="h-2 rounded-full bg-zinc-100 overflow-hidden">
                        <div
                          className="h-full bg-zinc-950 rounded-full"
                          style={{
                            width: `${Math.round((count / Math.max(listings.length, 1)) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3">
                  <h2 className="text-sm font-bold text-zinc-950">Vehicle Body Categories</h2>
                  {bodyTypeCounts.map(([body, count]) => (
                    <div key={body} className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="font-medium text-zinc-800">{body}</span>
                        <span className="font-mono font-bold">{count}</span>
                      </div>
                      <div className="h-2 rounded-full bg-zinc-100 overflow-hidden">
                        <div
                          className="h-full bg-zinc-700 rounded-full"
                          style={{
                            width: `${Math.round((count / Math.max(listings.length, 1)) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-3">
                <h2 className="text-sm font-bold text-zinc-950">Listing Reports Queue</h2>
                {reports.length === 0 ? (
                  <p className="text-xs text-zinc-500 py-6 text-center">
                    No listing reports have been submitted.
                  </p>
                ) : (
                  <div className="divide-y divide-zinc-100">
                    {reports.map((r) => (
                      <div
                        key={r.id}
                        className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <StatusChip
                              label={r.status ?? 'OPEN'}
                              dark={(r.status ?? 'OPEN') === 'OPEN'}
                            />
                            <span className="font-bold text-zinc-950">{r.reason}</span>
                          </div>
                          <p className="text-zinc-600 mt-1">{r.details}</p>
                          <p className="text-[11px] font-mono text-zinc-400 mt-0.5">
                            Listing: {r.listingId} · {formatRelativeDate(r.createdAt)}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {(['REVIEWED', 'RESOLVED', 'DISMISSED'] as const).map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => void updateReportStatus(r.id, st)}
                              className="px-2.5 py-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-950 hover:text-white font-semibold cursor-pointer"
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 12. ADMINISTRATOR & SUPER ADMIN MANAGEMENT (SUPER_ADMIN EXCLUSIVE) */}
          {section === 'admins' && isSuperAdmin && (() => {
            const promotableUsers = userAccounts.filter(
              (u) => u.role !== 'SUPER_ADMIN' && u.status !== 'suspended'
            );
            const selectedPromoUser = promotableUsers.find((u) => u.uid === promoUserUid);
            const activeSuperAdminList = [
              ...userAccounts
                .filter((u) => u.role === 'SUPER_ADMIN')
                .map((u) => ({
                  uid: u.uid,
                  name: u.name,
                  email: u.email,
                  isRoot: u.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase(),
                })),
              ...adminRoleAssignments
                .filter(
                  (a) =>
                    a.role === 'SUPER_ADMIN' &&
                    a.status === 'active' &&
                    !userAccounts.some((u) => u.uid === a.uid && u.role === 'SUPER_ADMIN')
                )
                .map((a) => ({
                  uid: a.uid,
                  name: a.name,
                  email: a.email,
                  isRoot: a.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase(),
                })),
              ...superAdminBadges
                .filter(
                  (b) =>
                    b.active &&
                    !userAccounts.some((u) => u.uid === b.uid && u.role === 'SUPER_ADMIN') &&
                    !adminRoleAssignments.some(
                      (a) => a.uid === b.uid && a.role === 'SUPER_ADMIN' && a.status === 'active'
                    )
                )
                .map((b) => ({
                  uid: b.uid,
                  name: b.displayName,
                  email: 'Verified Super Admin',
                  isRoot: false,
                })),
            ];

            return (
              <div className="space-y-6">
                <div>
                  <h1 className="text-xl font-bold text-zinc-950">
                    Super Admin, Administrator & Support Management
                  </h1>
                  <p className="text-xs text-zinc-600 mt-0.5">
                    Promote any registered user to Super Admin with a Golden Verified Badge in one
                    step, or assign scoped ADMIN and AGENT roles. Ordinary staff cannot self-escalate.
                  </p>
                </div>

                {/* Simple 1-Step Super Admin Promotion + Active Super Admins */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-6 bg-white border border-amber-300/90 rounded-2xl p-5 space-y-4 shadow-xs">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="text-sm font-bold text-zinc-950 flex items-center gap-2">
                          <span>Make Another User a Super Admin</span>
                          <GoldenVerifiedBadge size="sm" />
                        </h2>
                        <p className="text-xs text-zinc-600 mt-1">
                          Once someone has created an account on KARVO, pick their name below or
                          enter their email to grant instant Super Admin access &amp; a Golden
                          Verified Badge.
                        </p>
                      </div>
                    </div>

                    {/* Option A: Quick-Pick Registered Account */}
                    <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200 space-y-2.5">
                      <label className="block text-xs font-semibold text-zinc-800">
                        Option 1: Select Registered User Account
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <select
                          value={promoUserUid}
                          onChange={(e) => setPromoUserUid(e.target.value)}
                          className="flex-1 h-10 px-3 rounded-xl border border-zinc-200 bg-white text-xs text-zinc-900"
                        >
                          <option value="">
                            {promotableUsers.length > 0
                              ? 'Choose a registered user...'
                              : 'No eligible non-Super Admin accounts loaded'}
                          </option>
                          {promotableUsers.map((u) => (
                            <option key={u.uid} value={u.uid}>
                              {u.name} ({u.email}) · {u.role}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={!selectedPromoUser || promoBusy}
                          onClick={() => {
                            if (!selectedPromoUser) return;
                            setConfirmDialog({
                              title: `Make ${selectedPromoUser.name} a Super Admin?`,
                              description: `Grants full Super Admin permissions and a Golden Verified Badge to ${selectedPromoUser.email}.`,
                              confirmLabel: 'Make Super Admin',
                              onConfirm: async () => {
                                setPromoBusy(true);
                                try {
                                  await promoteUserToSuperAdmin({
                                    uid: selectedPromoUser.uid,
                                    email: selectedPromoUser.email,
                                    name: selectedPromoUser.name,
                                  });
                                  setPromoUserUid('');
                                } finally {
                                  setPromoBusy(false);
                                }
                              },
                            });
                          }}
                          className="h-10 px-4 rounded-xl bg-zinc-950 hover:bg-zinc-800 disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                        >
                          <GoldenVerifiedBadge size="xs" darkSurface />
                          <span>Make Super Admin</span>
                        </button>
                      </div>
                    </div>

                    {/* Option B: Enter Registered Email */}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const clean = promoEmailInput.trim();
                        if (!clean) return;
                        setConfirmDialog({
                          title: `Promote ${clean} to Super Admin?`,
                          description:
                            'Looks up the registered KARVO account by email, upgrades their permissions to SUPER_ADMIN, and awards their Golden Verified Badge.',
                          confirmLabel: 'Promote by Email',
                          onConfirm: async () => {
                            setPromoBusy(true);
                            try {
                              const ok = await promoteUserByEmailToSuperAdmin(clean);
                              if (ok) setPromoEmailInput('');
                            } finally {
                              setPromoBusy(false);
                            }
                          },
                        });
                      }}
                      className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200 space-y-2.5"
                    >
                      <label className="block text-xs font-semibold text-zinc-800">
                        Option 2: Or Enter Registered Account Email
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="email"
                          value={promoEmailInput}
                          onChange={(e) => setPromoEmailInput(e.target.value)}
                          placeholder="user@gmail.com"
                          className="flex-1 h-10 px-3 rounded-xl border border-zinc-200 bg-white text-xs"
                        />
                        <button
                          type="submit"
                          disabled={!promoEmailInput.trim() || promoBusy}
                          className="h-10 px-4 rounded-xl border border-zinc-950 bg-white hover:bg-zinc-950 hover:text-white disabled:opacity-40 text-zinc-950 text-xs font-semibold cursor-pointer shrink-0 transition-colors"
                        >
                          Promote Email
                        </button>
                      </div>
                    </form>
                  </div>

                  {/* Active Golden Verified Super Admins */}
                  <div className="lg:col-span-6 bg-white border border-zinc-200 rounded-2xl p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-sm font-bold text-zinc-950 flex items-center gap-2">
                        <span>Active Super Admins</span>
                        <GoldenVerifiedBadge size="sm" showLabel label={`${activeSuperAdminList.length}`} />
                      </h2>
                    </div>
                    <div className="divide-y divide-zinc-100">
                      {activeSuperAdminList.map((sa) => (
                        <div
                          key={sa.uid}
                          className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-zinc-950">{sa.name}</span>
                              <GoldenVerifiedBadge size="sm" showLabel label="Golden Verified" />
                              {sa.isRoot && (
                                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-zinc-950 text-white">
                                  PRIMARY OWNER
                                </span>
                              )}
                            </div>
                            <p className="font-mono text-[11px] text-zinc-500 mt-1 truncate">
                              {sa.email}
                            </p>
                          </div>
                          {!sa.isRoot && (
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDialog({
                                  title: `Remove Super Admin from ${sa.name}?`,
                                  description:
                                    'Revokes Super Admin access and removes their Golden Verified Badge.',
                                  confirmLabel: 'Remove Super Admin',
                                  onConfirm: () => revokeSuperAdminRole(sa.uid),
                                })
                              }
                              className="px-3 py-1.5 rounded-lg border border-zinc-300 text-zinc-800 hover:bg-zinc-950 hover:text-white font-semibold cursor-pointer shrink-0"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      ))}
                      {activeSuperAdminList.length === 0 && (
                        <p className="text-xs text-zinc-500 py-6 text-center">
                          No active Super Admins loaded yet.
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!newStaffUid.trim() || !newStaffEmail.trim() || !newStaffName.trim()) return;
                      void assignAdminOrAgentRole({
                        uid: newStaffUid.trim(),
                        email: newStaffEmail.trim(),
                        name: newStaffName.trim(),
                        role: newStaffRole,
                        permissions:
                          newStaffRole === 'AGENT'
                            ? ['manage_support']
                            : newStaffRole === 'SUPER_ADMIN'
                            ? ALL_PERMISSIONS.map((p) => p.id)
                            : newStaffPerms,
                      });
                      setNewStaffUid('');
                      setNewStaffEmail('');
                      setNewStaffName('');
                    }}
                    className="lg:col-span-5 bg-white border border-zinc-200 rounded-2xl p-5 space-y-4"
                  >
                    <h2 className="text-sm font-bold text-zinc-950">Assign Staff or Admin Role</h2>
                    {userAccounts.length > 0 && (
                      <div>
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">
                          Quick-Fill from Registered Account
                        </label>
                        <select
                          value=""
                          onChange={(e) => {
                            const picked = userAccounts.find((u) => u.uid === e.target.value);
                            if (picked) {
                              setNewStaffUid(picked.uid);
                              setNewStaffName(picked.name);
                              setNewStaffEmail(picked.email);
                            }
                          }}
                          className="w-full h-10 px-3 rounded-xl border border-zinc-200 bg-zinc-50 text-xs"
                        >
                          <option value="">Pick an existing account (auto-fills UID)...</option>
                          {userAccounts.map((u) => (
                            <option key={u.uid} value={u.uid}>
                              {u.name} ({u.email})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">
                        Firebase User UID *
                      </label>
                      <input
                        type="text"
                        value={newStaffUid}
                        onChange={(e) => setNewStaffUid(e.target.value)}
                        placeholder="Paste or quick-fill Firebase Auth UID"
                        className="w-full h-10 px-3 rounded-xl border border-zinc-200 text-xs font-mono"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">
                        Staff Name *
                      </label>
                      <input
                        type="text"
                        value={newStaffName}
                        onChange={(e) => setNewStaffName(e.target.value)}
                        placeholder="Full name"
                        className="w-full h-10 px-3 rounded-xl border border-zinc-200 text-xs"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">
                        Verified Google Email *
                      </label>
                      <input
                        type="email"
                        value={newStaffEmail}
                        onChange={(e) => setNewStaffEmail(e.target.value)}
                        placeholder="Karvogroup@outlook.com"
                        className="w-full h-10 px-3 rounded-xl border border-zinc-200 text-xs"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">Role</label>
                      <select
                        value={newStaffRole}
                        onChange={(e) =>
                          setNewStaffRole(e.target.value as 'SUPER_ADMIN' | 'ADMIN' | 'AGENT')
                        }
                        className="w-full h-10 px-3 rounded-xl border border-zinc-200 text-xs"
                      >
                        <option value="ADMIN">ADMIN (Scoped Moderation)</option>
                        <option value="AGENT">AGENT (KARVO Support Desk)</option>
                        <option value="SUPER_ADMIN">SUPER_ADMIN (Full Access + Golden Badge)</option>
                      </select>
                    </div>

                    {newStaffRole === 'ADMIN' && (
                      <div className="space-y-1.5">
                        <p className="text-xs font-semibold text-zinc-700">Granular Permissions</p>
                        {ALL_PERMISSIONS.map((perm) => (
                          <label
                            key={perm.id}
                            className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={newStaffPerms.includes(perm.id)}
                              onChange={(e) =>
                                setNewStaffPerms((prev) =>
                                  e.target.checked
                                    ? [...prev, perm.id]
                                    : prev.filter((p) => p !== perm.id)
                                )
                              }
                              className="accent-zinc-950"
                            />
                            <span>{perm.label}</span>
                          </label>
                        ))}
                      </div>
                    )}

                    <button
                      type="submit"
                      className="w-full h-10 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold cursor-pointer"
                    >
                      {newStaffRole === 'SUPER_ADMIN'
                        ? 'Grant Super Admin + Golden Badge'
                        : 'Grant Scoped Access'}
                    </button>
                  </form>

                  <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-2xl p-5 space-y-3">
                    <h2 className="text-sm font-bold text-zinc-950">
                      Active Staff Role Assignments
                    </h2>
                    {adminRoleAssignments.length === 0 ? (
                      <p className="text-xs text-zinc-500 py-8 text-center">
                        No delegated Super Admins, admins, or support agents yet.
                      </p>
                    ) : (
                      <div className="divide-y divide-zinc-100">
                        {adminRoleAssignments.map((a) => {
                          const isRoot =
                            a.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();
                          return (
                            <div
                              key={a.uid}
                              className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                            >
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-bold text-zinc-950">{a.name}</span>
                                  {a.role === 'SUPER_ADMIN' && (
                                    <GoldenVerifiedBadge size="sm" />
                                  )}
                                  <StatusChip
                                    label={a.role}
                                    dark={a.role === 'ADMIN' || a.role === 'SUPER_ADMIN'}
                                  />
                                  <StatusChip label={a.status} />
                                </div>
                                <p className="font-mono text-[11px] text-zinc-500 mt-0.5">
                                  {a.email} · UID: {a.uid}
                                </p>
                                <p className="text-[11px] text-zinc-600 mt-0.5">
                                  Permissions:{' '}
                                  {a.role === 'SUPER_ADMIN'
                                    ? 'Full Super Admin Control'
                                    : a.permissions.join(', ') || 'support only'}
                                </p>
                              </div>
                              {a.status === 'active' && !isRoot && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmDialog({
                                      title: `Revoke ${a.role} access for ${a.name}?`,
                                      description: 'Immediately removes all administrative privileges.',
                                      confirmLabel: 'Revoke Access',
                                      onConfirm: () => revokeAdminOrAgentRole(a.uid),
                                    })
                                  }
                                  className="px-3 py-1.5 rounded-lg border border-zinc-950 text-zinc-950 hover:bg-zinc-950 hover:text-white font-semibold cursor-pointer shrink-0"
                                >
                                  Revoke
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* 13. AUDIT LOGS (SUPER_ADMIN EXCLUSIVE) */}
          {section === 'audit' && isSuperAdmin && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold text-zinc-950">Immutable Audit Logs</h1>
                  <p className="text-xs text-zinc-600 mt-0.5">
                    Every private chat inspection, KYC approval, moderation decision, and role
                    change is permanently recorded.
                  </p>
                </div>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={auditSearch}
                    onChange={(e) => setAuditSearch(e.target.value)}
                    placeholder="Filter action, actor, summary..."
                    className="h-9 pl-8 pr-3 rounded-xl border border-zinc-200 bg-white text-xs"
                  />
                </div>
              </div>

              <div className="bg-white border border-zinc-200 rounded-2xl divide-y divide-zinc-100">
                {filteredAuditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <StatusChip label={log.action} dark />
                        <span className="font-mono text-[11px] text-zinc-500">
                          {log.targetType} / {log.targetId}
                        </span>
                      </div>
                      <p className="mt-1 font-medium text-zinc-900">{log.summary}</p>
                      <p className="text-[11px] font-mono text-zinc-500 mt-0.5">
                        Actor: {log.actorEmail} ({log.actorRole})
                      </p>
                    </div>
                    <span className="font-mono text-[11px] text-zinc-400 shrink-0">
                      {formatRelativeDate(log.createdAt)}
                    </span>
                  </div>
                ))}
                {filteredAuditLogs.length === 0 && (
                  <p className="p-8 text-xs text-zinc-500 text-center">No audit entries yet.</p>
                )}
              </div>
            </div>
          )}

          {/* 14. PLATFORM SETTINGS (SUPER_ADMIN EXCLUSIVE) */}
          {section === 'settings' && isSuperAdmin && (
            <div className="space-y-5 max-w-3xl">
              <div>
                <h1 className="text-xl font-bold text-zinc-950">Platform Governance Settings</h1>
                <p className="text-xs text-zinc-600 mt-0.5">
                  Configure dealer listing pre-approval rules, buyer upload moderation, support SLA,
                  and marketplace vehicle categories.
                </p>
              </div>

              <div className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-5">
                <div className="flex items-center justify-between gap-4 pb-4 border-b border-zinc-100">
                  <div>
                    <p className="text-sm font-bold text-zinc-950">
                      Require Super Admin Approval Before Vehicle Listings Go Public
                    </p>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      When enabled, new dealer uploads enter PENDING REVIEW until approved.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settingsDraft.requireListingApproval}
                    onClick={() =>
                      setSettingsDraft((prev) => ({
                        ...prev,
                        requireListingApproval: !prev.requireListingApproval,
                      }))
                    }
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                      settingsDraft.requireListingApproval ? 'bg-zinc-950' : 'bg-zinc-200'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                        settingsDraft.requireListingApproval ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-4 pb-4 border-b border-zinc-100">
                  <div>
                    <p className="text-sm font-bold text-zinc-950">
                      Moderate Buyer Community & Chat Uploads
                    </p>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      Route buyer-uploaded media into the Buyer Upload Review queue.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settingsDraft.requireBuyerUploadModeration}
                    onClick={() =>
                      setSettingsDraft((prev) => ({
                        ...prev,
                        requireBuyerUploadModeration: !prev.requireBuyerUploadModeration,
                      }))
                    }
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                      settingsDraft.requireBuyerUploadModeration ? 'bg-zinc-950' : 'bg-zinc-200'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                        settingsDraft.requireBuyerUploadModeration
                          ? 'translate-x-5'
                          : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-900 mb-1.5">
                    KARVO Support Auto-Escalation Threshold (Minutes)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={1440}
                    value={settingsDraft.autoEscalateUnavailableDealerMinutes}
                    onChange={(e) =>
                      setSettingsDraft((prev) => ({
                        ...prev,
                        autoEscalateUnavailableDealerMinutes: Number(e.target.value) || 15,
                      }))
                    }
                    className="w-40 h-10 px-3 rounded-xl border border-zinc-200 text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-900 mb-1.5">
                    Vehicle Body Categories
                  </label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {settingsDraft.vehicleCategories.map((cat) => (
                      <span
                        key={cat}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-100 border border-zinc-200 text-xs font-medium"
                      >
                        <span>{cat}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setSettingsDraft((prev) => ({
                              ...prev,
                              vehicleCategories: prev.vehicleCategories.filter((c) => c !== cat),
                            }))
                          }
                          aria-label={`Remove ${cat}`}
                          className="text-zinc-500 hover:text-zinc-950 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newCategoryInput}
                      onChange={(e) => setNewCategoryInput(e.target.value)}
                      placeholder="Add category (e.g. Electric Van)"
                      className="flex-1 h-9 px-3 rounded-xl border border-zinc-200 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const clean = newCategoryInput.trim();
                        if (!clean || settingsDraft.vehicleCategories.includes(clean)) return;
                        setSettingsDraft((prev) => ({
                          ...prev,
                          vehicleCategories: [...prev.vehicleCategories, clean],
                        }));
                        setNewCategoryInput('');
                      }}
                      className="h-9 px-3 rounded-xl border border-zinc-300 bg-white hover:bg-zinc-100 text-xs font-semibold cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-900 mb-1.5">
                    Default KARVO Support Greeting
                  </label>
                  <textarea
                    rows={2}
                    value={settingsDraft.supportGreeting ?? ''}
                    onChange={(e) =>
                      setSettingsDraft((prev) => ({ ...prev, supportGreeting: e.target.value }))
                    }
                    className="w-full p-3 rounded-xl border border-zinc-200 text-xs"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => void updatePlatformSettings(settingsDraft)}
                  className="h-10 px-5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold cursor-pointer"
                >
                  Save Platform Settings
                </button>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Private KYC Document Preview Modal */}
      {previewDoc && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl max-w-xl w-full overflow-hidden border border-zinc-200 shadow-2xl">
            <div className="px-5 py-3.5 border-b border-zinc-200 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-zinc-950">{previewDoc.fileName}</p>
                <p className="text-[11px] font-mono text-zinc-500">
                  {previewDoc.docCategory} · Private Super Admin Access Only
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="w-8 h-8 rounded-lg hover:bg-zinc-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 bg-zinc-50 flex flex-col items-center justify-center min-h-[260px]">
              {previewDoc.previewData ? (
                <img
                  src={previewDoc.previewData}
                  alt={previewDoc.fileName}
                  className="max-h-[400px] w-auto rounded-lg border border-zinc-200"
                />
              ) : (
                <div className="text-center space-y-2">
                  <FileText className="w-10 h-10 text-zinc-400 mx-auto" />
                  <p className="text-xs font-semibold text-zinc-900">{previewDoc.fileName}</p>
                  <p className="text-[11px] text-zinc-500">
                    MIME: {previewDoc.mimeType} · Uploaded {formatRelativeDate(previewDoc.uploadedAt)}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Destructive Actions */}
      {confirmDialog && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-zinc-200 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-zinc-950 text-white flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-zinc-950">{confirmDialog.title}</h3>
                <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
                  {confirmDialog.description}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="h-9 px-4 rounded-xl border border-zinc-200 bg-white text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const fn = confirmDialog.onConfirm;
                  setConfirmDialog(null);
                  void fn();
                }}
                className="h-9 px-4 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold cursor-pointer"
              >
                {confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
