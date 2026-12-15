import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  applyEmailVerificationCode,
  confirmResetPassword,
  consumeGoogleRedirectResult,
  deleteAuthenticatedUser,
  loginWithEmail,
  loginWithGoogle,
  logoutUser,
  mapFirebaseAuthError,
  registerWithEmail,
  reloadCurrentUser,
  requestPasswordReset,
  resendVerificationEmail as sendVerificationEmailService,
  updateAccountPassword,
  verifyResetCode,
} from '../services/authService';
import {
  auth,
  db,
  handleFirestoreError,
  isOfflineFirestoreError,
  OperationType,
  sanitizeFirestoreId,
  SUPER_ADMIN_EMAIL,
  toIsoString,
} from '../firebase';
import { DEFAULT_FILTERS } from '../data/seedData';
import type {
  AccountProfile,
  AdminNotification,
  AdminNotificationType,
  AdminPermission,
  AdminRoleAssignment,
  AppView,
  AuditLogEntry,
  BuyerUploadRecord,
  BuyerUploadSource,
  BuyerUploadStatus,
  CarListing,
  ChatMessage,
  ChatThread,
  CommunityPost,
  DashboardTab,
  DealerKycProfile,
  DealerProfile,
  DealerVerificationRecord,
  DealerVerificationStatus,
  ListingReport,
  ListingStatus,
  MarketplaceFilters,
  OfferRecord,
  PlatformSettings,
  PrivateKycDocument,
  PublicSuperAdminBadge,
  SavedSearch,
  SystemRole,
  UserAccountRecord,
  VehicleModerationStatus,
} from '../types/marketplace';
import { filterAndSortListings } from '../utils/filterListings';

const STORAGE_KEY = 'karvo_production_state_v2';
const LEGACY_STORAGE_KEY = 'karvo_automobile_state_v1';

const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  requireListingApproval: false,
  requireBuyerUploadModeration: true,
  autoEscalateUnavailableDealerMinutes: 15,
  vehicleCategories: ['SUV', 'Sedan', 'Crossover', 'Pickup', 'Coupe', 'Hatchback'],
  supportGreeting:
    'Hello from KARVO Support. Our dealership partner is currently unavailable, so an authorized KARVO specialist is assisting you directly.',
  updatedAt: new Date().toISOString(),
  updatedByUid: 'system',
};

export type AuthScreenMode = 'login' | 'signup' | 'forgot' | 'reset_confirm' | 'verify_email';

interface PersistedState {
  listings: CarListing[];
  dealers?: DealerProfile[];
  savedIds: string[];
  compareIds?: string[];
  savedSearches: SavedSearch[];
  threads: ChatThread[];
  posts: CommunityPost[];
  reports: ListingReport[];
  buyerUploads?: BuyerUploadRecord[];
  offers?: OfferRecord[];
  adminNotifications?: AdminNotification[];
  auditLogs?: AuditLogEntry[];
  platformSettings?: PlatformSettings;
}

interface MarketplaceContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  view: AppView;
  setView: (view: AppView) => void;
  isSignedIn: boolean;
  accountUser: AccountProfile | null;
  isSuperAdmin: boolean;
  isAdminOrAbove: boolean;
  isStaff: boolean;
  hasPermission: (perm: AdminPermission) => boolean;
  authScreenMode: AuthScreenMode;
  setAuthScreenMode: (mode: AuthScreenMode) => void;
  resetOobCode: string | null;
  resetEmailTarget: string | null;
  clearPasswordResetState: () => void;
  confirmPasswordResetAction: (newPassword: string) => Promise<{ ok: boolean; error?: string }>;
  resendVerificationEmail: () => Promise<{ ok: boolean; error?: string }>;
  refreshEmailVerification: () => Promise<boolean>;
  changePassword: (params: {
    currentPassword?: string;
    newPassword: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  signInWithGoogle: (options?: {
    keepModalOpen?: boolean;
    rememberMe?: boolean;
  }) => Promise<User | null>;
  signUpWithEmail: (params: {
    name: string;
    email: string;
    password: string;
    role: 'buyer' | 'dealer';
    rememberMe?: boolean;
    dealerKyc?: DealerKycProfile;
  }) => Promise<{ ok: boolean; error?: string; verificationSent?: boolean }>;
  signInWithEmail: (
    email: string,
    password: string,
    rememberMe?: boolean
  ) => Promise<{ ok: boolean; error?: string }>;
  sendPasswordReset: (email: string) => Promise<{ ok: boolean; error?: string }>;
  completeDealerRegistration: (params: {
    dealershipName: string;
    contactEmail: string;
    dealerKyc: DealerKycProfile;
  }) => Promise<{ ok: boolean; error?: string }>;
  signOutDemo: () => Promise<void>;
  updateAccountProfile: (updates: Partial<AccountProfile>) => Promise<void>;
  deleteAccount: (currentPassword?: string) => Promise<{ ok: boolean; error?: string }>;
  loginModalOpen: boolean;
  setLoginModalOpen: (open: boolean) => void;
  authModalPreset: { mode: 'login' | 'signup'; role: 'buyer' | 'dealer' };
  openAuthModal: (mode?: AuthScreenMode, role?: 'buyer' | 'dealer') => void;
  dashboardTab: DashboardTab;
  setDashboardTab: (tab: DashboardTab) => void;
  selectedCarId: string | null;
  openCarDetail: (carId: string) => void;
  selectedDealerId: string | null;
  openDealerProfile: (dealerId: string) => void;
  selectedBuyerName: string | null;
  openBuyerProfile: (buyerName: string) => void;
  listings: CarListing[];
  publicListings: CarListing[];
  dealers: DealerProfile[];
  getDealerById: (id: string) => DealerProfile | undefined;
  filters: MarketplaceFilters;
  setFilters: React.Dispatch<React.SetStateAction<MarketplaceFilters>>;
  resetFilters: () => void;
  filteredListings: CarListing[];
  savedIds: string[];
  toggleSaved: (carId: string) => void;
  compareIds: string[];
  compareOpen: boolean;
  setCompareOpen: (open: boolean) => void;
  toggleCompare: (carId: string) => void;
  removeFromCompare: (carId: string) => void;
  clearCompare: () => void;
  savedSearches: SavedSearch[];
  saveCurrentSearch: (label?: string) => void;
  applySavedSearch: (search: SavedSearch) => void;
  deleteSavedSearch: (id: string) => void;
  threads: ChatThread[];
  activeThreadId: string | null;
  setActiveThreadId: (id: string | null) => void;
  sendMessageOrOffer: (params: {
    listingId: string;
    dealerId: string;
    buyerName?: string;
    text: string;
    offerAmountNgn?: number;
    attachedListingId?: string;
  }) => string;
  replyInThread: (
    threadId: string,
    text: string,
    senderRole?: 'buyer' | 'dealer',
    attachedListingId?: string
  ) => void;
  respondToOffer: (threadId: string, messageId: string, status: 'accepted' | 'declined') => void;
  markThreadRead: (threadId: string) => void;
  createListing: (
    listing: Omit<CarListing, 'id' | 'createdAt' | 'views' | 'inquiries'>
  ) => CarListing | null;
  updateListingStatus: (listingId: string, status: ListingStatus) => void;
  updateListingPrice: (listingId: string, priceNgn: number) => void;
  toggleListingFeatured: (listingId: string) => void;
  deleteListing: (listingId: string) => void;
  posts: CommunityPost[];
  createCommunityPost: (post: {
    title: string;
    body: string;
    category: CommunityPost['category'];
    authorName: string;
    authorRole: CommunityPost['authorRole'];
    imageUrl?: string;
    dealerId?: string;
    attachedListingId?: string;
  }) => void;
  togglePostLike: (postId: string) => void;
  togglePostSave: (postId: string) => void;
  addPostComment: (
    postId: string,
    text: string,
    authorName?: string,
    parentCommentId?: string
  ) => void;
  toggleCommentLike: (postId: string, commentId: string) => void;
  watchedPostIds: string[];
  activeCommunityPostId: string | null;
  communityModalDealerScope: string | null;
  openCommunityPost: (postId: string, dealerScopeId?: string | null) => void;
  closeCommunityPost: () => void;
  reportListing: (listingId: string, reason: string, details: string) => void;
  reports: ListingReport[];
  toastMessage: string | null;
  showToast: (msg: string) => void;

  // Super Admin & Operational State + Actions
  superAdminBadges: PublicSuperAdminBadge[];
  isVerifiedSuperAdminAuthor: (uid?: string, name?: string, authorRole?: string) => boolean;
  userAccounts: UserAccountRecord[];
  adminRoleAssignments: AdminRoleAssignment[];
  dealerVerifications: DealerVerificationRecord[];
  buyerUploads: BuyerUploadRecord[];
  offers: OfferRecord[];
  adminNotifications: AdminNotification[];
  auditLogs: AuditLogEntry[];
  platformSettings: PlatformSettings;
  loadVerificationDocuments: (appId: string) => Promise<PrivateKycDocument[]>;
  reviewDealerVerification: (
    appId: string,
    nextStatus: DealerVerificationStatus,
    note: string,
    requestedAdditionalDocs?: string
  ) => Promise<void>;
  moderateVehicleListing: (
    vehicleId: string,
    status: VehicleModerationStatus,
    reason?: string
  ) => Promise<void>;
  moderateBuyerUpload: (
    uploadId: string,
    status: BuyerUploadStatus,
    reason: string
  ) => Promise<void>;
  recordBuyerUpload: (params: {
    source: BuyerUploadSource;
    title: string;
    fileName: string;
    fileType: string;
    fileUrl: string;
    relatedId?: string;
  }) => Promise<void>;
  inspectChatSilently: (threadId: string) => Promise<ChatMessage[]>;
  markDealerUnavailable: (threadId: string, unavailable: boolean) => Promise<void>;
  assignSupportAgent: (threadId: string, agentUid: string, agentName: string) => Promise<void>;
  takeOverSupportChat: (threadId: string) => Promise<void>;
  resolveSupportChat: (threadId: string) => Promise<void>;
  sendKarvoSupportReply: (threadId: string, text: string) => Promise<void>;
  toggleUserSuspension: (uid: string, nextStatus: 'active' | 'suspended') => Promise<void>;
  deleteUserByAdmin: (uid: string) => Promise<void>;
  promoteUserToSuperAdmin: (target: { uid: string; email: string; name: string }) => Promise<void>;
  promoteUserByEmailToSuperAdmin: (email: string) => Promise<boolean>;
  revokeSuperAdminRole: (uid: string) => Promise<void>;
  assignAdminOrAgentRole: (params: {
    uid: string;
    email: string;
    name: string;
    role: 'SUPER_ADMIN' | 'ADMIN' | 'AGENT';
    permissions: AdminPermission[];
  }) => Promise<void>;
  revokeAdminOrAgentRole: (uid: string) => Promise<void>;
  updatePlatformSettings: (updates: Partial<PlatformSettings>) => Promise<void>;
  markAdminNotificationRead: (notifId: string) => Promise<void>;
  markAllAdminNotificationsRead: () => Promise<void>;
  updateReportStatus: (
    reportId: string,
    status: 'OPEN' | 'REVIEWED' | 'RESOLVED' | 'DISMISSED'
  ) => Promise<void>;
  deleteCommunityPostByAdmin: (postId: string, reason: string) => Promise<void>;
  refreshStaffData: () => Promise<void>;
}

const MarketplaceContext = createContext<MarketplaceContextValue | null>(null);

function normalizeListings(raw: CarListing[]): CarListing[] {
  return raw.map((car) => ({
    ...car,
    moderationStatus: car.moderationStatus ?? 'APPROVED',
  }));
}

function loadInitialState(): PersistedState {
  try {
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      const normalizedListings = Array.isArray(parsed.listings)
        ? normalizeListings(parsed.listings)
        : [];
      const dealersList = Array.isArray(parsed.dealers) ? parsed.dealers : [];
      const threadsList = Array.isArray(parsed.threads) ? parsed.threads : [];
      const postsList = Array.isArray(parsed.posts) ? parsed.posts : [];

      return {
        listings: normalizedListings,
        dealers: dealersList,
        savedIds: Array.isArray(parsed.savedIds) ? parsed.savedIds : [],
        compareIds: Array.isArray(parsed.compareIds) ? parsed.compareIds.slice(0, 3) : [],
        savedSearches: Array.isArray(parsed.savedSearches) ? parsed.savedSearches : [],
        threads: threadsList,
        posts: postsList,
        reports: Array.isArray(parsed.reports) ? parsed.reports : [],
        buyerUploads: Array.isArray(parsed.buyerUploads) ? parsed.buyerUploads : [],
        offers: Array.isArray(parsed.offers) ? parsed.offers : [],
        adminNotifications: Array.isArray(parsed.adminNotifications) ? parsed.adminNotifications : [],
        auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
        platformSettings: parsed.platformSettings ?? DEFAULT_PLATFORM_SETTINGS,
      };
    }
  } catch {
    // Ignore malformed localStorage and start clean
  }

  return {
    listings: [],
    dealers: [],
    savedIds: [],
    compareIds: [],
    savedSearches: [],
    threads: [],
    posts: [],
    reports: [],
    buyerUploads: [],
    offers: [],
    adminNotifications: [],
    auditLogs: [],
    platformSettings: DEFAULT_PLATFORM_SETTINGS,
  };
}

interface ParsedRoute {
  view: AppView;
  authMode?: AuthScreenMode;
  carId?: string;
  dealerId?: string;
  buyerName?: string;
}

function parseRouteFromLocation(): ParsedRoute {
  if (typeof window === 'undefined') return { view: 'landing' };
  const rawPath = window.location.pathname.replace(/\/+$/, '') || '/';
  const lower = rawPath.toLowerCase();

  if (lower === '/' || lower === '/home') return { view: 'landing' };
  if (lower === '/marketplace') return { view: 'marketplace' };
  if (lower === '/sell') return { view: 'create' };
  if (lower === '/dashboard') return { view: 'dashboard' };
  if (lower === '/community') return { view: 'community' };
  if (lower === '/settings') return { view: 'settings' };
  if (lower === '/admin') return { view: 'super_admin' };
  if (lower === '/login') return { view: 'auth', authMode: 'login' };
  if (lower === '/signup' || lower === '/register') return { view: 'auth', authMode: 'signup' };
  if (lower === '/forgot-password') return { view: 'auth', authMode: 'forgot' };
  if (lower === '/reset-password') return { view: 'auth', authMode: 'reset_confirm' };
  if (lower === '/verify-email') return { view: 'auth', authMode: 'verify_email' };

  if (lower.startsWith('/car/')) {
    const id = decodeURIComponent(rawPath.slice(5));
    if (id) return { view: 'detail', carId: id };
  }
  if (lower.startsWith('/dealer/')) {
    const id = decodeURIComponent(rawPath.slice(8));
    if (id) return { view: 'dealer', dealerId: id };
  }
  if (lower.startsWith('/buyer/')) {
    const name = decodeURIComponent(rawPath.slice(7));
    if (name) return { view: 'buyer', buyerName: name };
  }
  return { view: 'landing' };
}

function buildPathForState(params: {
  view: AppView;
  authMode?: AuthScreenMode;
  carId?: string | null;
  dealerId?: string | null;
  buyerName?: string | null;
}): string {
  switch (params.view) {
    case 'marketplace':
      return '/marketplace';
    case 'create':
      return '/sell';
    case 'dashboard':
      return '/dashboard';
    case 'community':
      return '/community';
    case 'settings':
      return '/settings';
    case 'super_admin':
      return '/admin';
    case 'detail':
      return params.carId ? `/car/${encodeURIComponent(params.carId)}` : '/marketplace';
    case 'dealer':
      return params.dealerId ? `/dealer/${encodeURIComponent(params.dealerId)}` : '/marketplace';
    case 'buyer':
      return params.buyerName ? `/buyer/${encodeURIComponent(params.buyerName)}` : '/community';
    case 'auth': {
      switch (params.authMode) {
        case 'signup':
          return '/signup';
        case 'forgot':
          return '/forgot-password';
        case 'reset_confirm':
          return '/reset-password';
        case 'verify_email':
          return '/verify-email';
        default:
          return '/login';
      }
    }
    default:
      return '/';
  }
}

export function MarketplaceProvider({ children }: { children: React.ReactNode }) {
  const initial = useMemo(() => loadInitialState(), []);
  const initialRoute = useMemo(() => parseRouteFromLocation(), []);

  const signupInFlightRef = useRef<string | null>(null);
  const selfHealUidRef = useRef<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [view, setViewState] = useState<AppView>(initialRoute.view);
  const [authScreenMode, setAuthScreenModeState] = useState<AuthScreenMode>(
    initialRoute.authMode ?? 'login'
  );
  const [resetOobCode, setResetOobCode] = useState<string | null>(null);
  const [resetEmailTarget, setResetEmailTarget] = useState<string | null>(null);
  const [accountUser, setAccountUser] = useState<AccountProfile | null>(null);
  const isSignedIn = accountUser !== null;
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [authModalPreset, setAuthModalPreset] = useState<{
    mode: 'login' | 'signup';
    role: 'buyer' | 'dealer';
  }>({ mode: 'login', role: 'buyer' });
  const [dashboardTab, setDashboardTab] = useState<DashboardTab>('saved');
  const [selectedCarId, setSelectedCarId] = useState<string | null>(
    initialRoute.carId ?? initial.listings[0]?.id ?? null
  );
  const [selectedDealerId, setSelectedDealerId] = useState<string | null>(
    initialRoute.dealerId ?? initial.dealers?.[0]?.id ?? null
  );
  const [selectedBuyerName, setSelectedBuyerName] = useState<string | null>(
    initialRoute.buyerName ?? null
  );
  const [listings, setListings] = useState<CarListing[]>(initial.listings);
  const [dealers, setDealers] = useState<DealerProfile[]>(initial.dealers ?? []);
  const [filters, setFilters] = useState<MarketplaceFilters>(DEFAULT_FILTERS);
  const [savedIds, setSavedIds] = useState<string[]>(initial.savedIds);
  const [compareIds, setCompareIds] = useState<string[]>(initial.compareIds ?? []);
  const [compareOpen, setCompareOpen] = useState(false);
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>(initial.savedSearches);
  const [threads, setThreads] = useState<ChatThread[]>(initial.threads);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(initial.threads[0]?.id ?? null);
  const [posts, setPosts] = useState<CommunityPost[]>(initial.posts);
  const [watchedPostIds, setWatchedPostIds] = useState<string[]>([]);
  const [activeCommunityPostId, setActiveCommunityPostId] = useState<string | null>(null);
  const [communityModalDealerScope, setCommunityModalDealerScope] = useState<string | null>(null);
  const [reports, setReports] = useState<ListingReport[]>(initial.reports);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Super Admin & Operations state
  const [superAdminBadges, setSuperAdminBadges] = useState<PublicSuperAdminBadge[]>([]);
  const [userAccounts, setUserAccounts] = useState<UserAccountRecord[]>([]);
  const [adminRoleAssignments, setAdminRoleAssignments] = useState<AdminRoleAssignment[]>([]);
  const [dealerVerifications, setDealerVerifications] = useState<DealerVerificationRecord[]>([]);
  const [buyerUploads, setBuyerUploads] = useState<BuyerUploadRecord[]>(initial.buyerUploads ?? []);
  const [offers, setOffers] = useState<OfferRecord[]>(initial.offers ?? []);
  const [adminNotifications, setAdminNotifications] = useState<AdminNotification[]>(
    initial.adminNotifications ?? []
  );
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(initial.auditLogs ?? []);
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>(
    initial.platformSettings ?? DEFAULT_PLATFORM_SETTINGS
  );

  // Authoritative server-backed role checks
  const isRootSuperAdmin = Boolean(
    firebaseUser &&
      firebaseUser.emailVerified &&
      firebaseUser.email?.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()
  );

  const isSuperAdmin = Boolean(
    firebaseUser &&
      firebaseUser.emailVerified &&
      accountUser?.accountStatus !== 'suspended' &&
      (isRootSuperAdmin || accountUser?.systemRole === 'SUPER_ADMIN')
  );

  const isAdminOrAbove = Boolean(
    isSuperAdmin ||
      (firebaseUser &&
        firebaseUser.emailVerified &&
        accountUser?.systemRole === 'ADMIN' &&
        accountUser.accountStatus !== 'suspended')
  );

  const isStaff = Boolean(
    isAdminOrAbove ||
      (firebaseUser &&
        firebaseUser.emailVerified &&
        accountUser?.systemRole === 'AGENT' &&
        accountUser.accountStatus !== 'suspended')
  );

  const isVerifiedSuperAdminAuthor = useCallback(
    (authorUid?: string, authorName?: string, authorRole?: string): boolean => {
      if (authorRole === 'Super Admin') return true;
      if (authorUid && superAdminBadges.some((b) => b.active && b.uid === authorUid)) return true;
      if (
        authorUid &&
        userAccounts.some((u) => u.uid === authorUid && u.role === 'SUPER_ADMIN')
      ) {
        return true;
      }
      if (
        authorName &&
        superAdminBadges.some(
          (b) => b.active && b.displayName.toLowerCase() === authorName.trim().toLowerCase()
        )
      ) {
        return true;
      }
      if (
        isSuperAdmin &&
        accountUser &&
        authorName &&
        accountUser.name.toLowerCase() === authorName.trim().toLowerCase()
      ) {
        return true;
      }
      return false;
    },
    [superAdminBadges, userAccounts, isSuperAdmin, accountUser]
  );

  const hasPermission = useCallback(
    (perm: AdminPermission): boolean => {
      if (isSuperAdmin) return true;
      if (!isAdminOrAbove) return false;
      return Boolean(accountUser?.adminPermissions?.includes(perm));
    },
    [isSuperAdmin, isAdminOrAbove, accountUser?.adminPermissions]
  );

  const pushPath = useCallback(
    (nextView: AppView, extra?: { authMode?: AuthScreenMode; carId?: string | null; dealerId?: string | null; buyerName?: string | null }) => {
      if (typeof window === 'undefined') return;
      const targetPath = buildPathForState({
        view: nextView,
        authMode: extra?.authMode ?? authScreenMode,
        carId: extra?.carId ?? selectedCarId,
        dealerId: extra?.dealerId ?? selectedDealerId,
        buyerName: extra?.buyerName ?? selectedBuyerName,
      });
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ view: nextView }, '', targetPath);
      }
    },
    [authScreenMode, selectedCarId, selectedDealerId, selectedBuyerName]
  );

  const setAuthScreenMode = useCallback(
    (mode: AuthScreenMode) => {
      setAuthScreenModeState(mode);
      if (view === 'auth') {
        pushPath('auth', { authMode: mode });
      }
    },
    [view, pushPath]
  );

  const setView = useCallback(
    (nextView: AppView) => {
      if (nextView === 'super_admin' && authReady && isSignedIn && !isStaff) {
        setToastMessage('Unauthorized: Restricted to KARVO Super Admin & authorized staff');
        return;
      }
      setViewState(nextView);
      pushPath(nextView);
    },
    [authReady, isSignedIn, isStaff, pushPath]
  );

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  // Helper to append immutable audit logs in Firestore
  const writeAuditLog = useCallback(
    async (entry: {
      action: string;
      targetType: string;
      targetId: string;
      summary: string;
    }) => {
      if (!firebaseUser || !accountUser) return;
      const actorRole: AuditLogEntry['actorRole'] = isSuperAdmin
        ? 'SUPER_ADMIN'
        : accountUser.systemRole === 'ADMIN'
        ? 'ADMIN'
        : 'AGENT';

      const id = `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const localRecord: AuditLogEntry = {
        id,
        actorUid: firebaseUser.uid,
        actorEmail: firebaseUser.email ?? accountUser.email ?? 'Karvogroup@outlook.com',
        actorRole,
        action: entry.action,
        targetType: entry.targetType,
        targetId: entry.targetId,
        summary: entry.summary,
        createdAt: new Date().toISOString(),
      };
      setAuditLogs((prev) => [localRecord, ...prev]);

      if (isStaff) {
        try {
          await setDoc(doc(db, 'audit_logs', id), {
            id,
            actorUid: firebaseUser.uid,
            actorEmail: localRecord.actorEmail,
            actorRole,
            action: entry.action.slice(0, 100),
            targetType: entry.targetType.slice(0, 60),
            targetId: entry.targetId.slice(0, 128),
            summary: entry.summary.slice(0, 500),
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `audit_logs/${id}`);
        }
      }
    },
    [firebaseUser, accountUser, isSuperAdmin, isStaff]
  );

  const pushAdminNotification = useCallback(
    async (params: {
      type: AdminNotificationType;
      title: string;
      message: string;
      relatedId?: string;
    }) => {
      const id = `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const localNotif: AdminNotification = {
        id,
        type: params.type,
        title: params.title.slice(0, 160),
        message: params.message.slice(0, 600),
        relatedId: params.relatedId ? sanitizeFirestoreId(params.relatedId) : undefined,
        read: false,
        createdAt: new Date().toISOString(),
      };
      setAdminNotifications((prev) => [localNotif, ...prev]);

      if (auth.currentUser) {
        try {
          await setDoc(doc(db, 'admin_notifications', id), {
            id,
            type: params.type,
            title: localNotif.title,
            message: localNotif.message,
            ...(localNotif.relatedId ? { relatedId: localNotif.relatedId } : {}),
            read: false,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `admin_notifications/${id}`);
        }
      }
    },
    []
  );

  // Sync public marketplace data from Firestore (bounded queries)
  const loadPublicData = useCallback(async (uid?: string) => {
    try {
      const settingsSnap = await getDoc(doc(db, 'platform_settings', 'global'));
      if (settingsSnap.exists()) {
        const data = settingsSnap.data();
        setPlatformSettings({
          requireListingApproval: Boolean(data.requireListingApproval),
          requireBuyerUploadModeration: data.requireBuyerUploadModeration !== false,
          autoEscalateUnavailableDealerMinutes:
            typeof data.autoEscalateUnavailableDealerMinutes === 'number'
              ? data.autoEscalateUnavailableDealerMinutes
              : 15,
          vehicleCategories: Array.isArray(data.vehicleCategories)
            ? data.vehicleCategories
            : DEFAULT_PLATFORM_SETTINGS.vehicleCategories,
          supportGreeting:
            typeof data.supportGreeting === 'string'
              ? data.supportGreeting
              : DEFAULT_PLATFORM_SETTINGS.supportGreeting,
          updatedAt: toIsoString(data.updatedAt),
          updatedByUid: String(data.updatedByUid ?? 'system'),
        });
      }
    } catch {
      // Public settings may not exist yet; keep defaults
    }

    try {
      const dealersSnap = await getDocs(query(collection(db, 'dealers'), limit(50)));
      if (!dealersSnap.empty) {
        const remoteDealers: DealerProfile[] = dealersSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerUid: data.ownerUid,
            name: String(data.name ?? 'Verified Dealer'),
            location: String(data.location ?? ''),
            city: String(data.city ?? 'Lagos'),
            verified: Boolean(data.verified),
            status: data.status ?? (data.verified ? 'VERIFIED' : 'PENDING'),
            cacNumber: String(data.cacNumber ?? ''),
            rating: Number(data.rating ?? 5.0),
            reviewCount: Number(data.reviewCount ?? 0),
            closedSales: Number(data.closedSales ?? 0),
            avgResponseMinutes: Number(data.avgResponseMinutes ?? 15),
            rank: Number(data.rank ?? 10),
            memberSince: String(data.memberSince ?? new Date().getFullYear()),
            planTier: data.planTier === 'Pro Showroom' ? 'Pro Showroom' : 'Verified Dealer',
            phoneVerified: Boolean(data.phoneVerified ?? true),
            idVerified: Boolean(data.idVerified ?? true),
            businessProofVerified: Boolean(data.businessProofVerified ?? true),
            bio: data.bio,
          };
        });
        setDealers((prev) => {
          const map = new Map<string, DealerProfile>(prev.map((d) => [d.id, d]));
          remoteDealers.forEach((d) => map.set(d.id, d));
          return Array.from(map.values());
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'dealers');
    }

    try {
      const approvedSnap = await getDocs(
        query(collection(db, 'vehicles'), where('moderationStatus', '==', 'APPROVED'), limit(80))
      );
      const remoteVehicles: CarListing[] = approvedSnap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as unknown as CarListing),
          id: d.id,
          createdAt: toIsoString(data.createdAt),
        };
      });

      if (uid) {
        try {
          const ownSnap = await getDocs(
            query(collection(db, 'vehicles'), where('ownerUid', '==', uid), limit(50))
          );
          ownSnap.docs.forEach((d) => {
            const data = d.data();
            const existingIdx = remoteVehicles.findIndex((v) => v.id === d.id);
            const item: CarListing = {
              ...(data as unknown as CarListing),
              id: d.id,
              isOwnListing: true,
              createdAt: toIsoString(data.createdAt),
            };
            if (existingIdx >= 0) remoteVehicles[existingIdx] = item;
            else remoteVehicles.unshift(item);
          });
        } catch (ownErr) {
          handleFirestoreError(ownErr, OperationType.LIST, 'vehicles');
        }
      }

      if (remoteVehicles.length > 0) {
        setListings((prev) => {
          const map = new Map<string, CarListing>(prev.map((l) => [l.id, l]));
          remoteVehicles.forEach((v) => map.set(v.id, v));
          return Array.from(map.values());
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'vehicles');
    }

    try {
      const postsSnap = await getDocs(query(collection(db, 'community_posts'), limit(40)));
      if (!postsSnap.empty) {
        const remotePosts: CommunityPost[] = postsSnap.docs.map((d) => {
          const data = d.data();
          return {
            ...(data as unknown as CommunityPost),
            id: d.id,
            createdAt: toIsoString(data.createdAt),
          };
        });
        setPosts((prev) => {
          const map = new Map<string, CommunityPost>(prev.map((p) => [p.id, p]));
          remotePosts.forEach((p) => map.set(p.id, p));
          return Array.from(map.values());
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'community_posts');
    }

    try {
      const badgesSnap = await getDocs(query(collection(db, 'super_admin_badges'), limit(50)));
      const badgesList: PublicSuperAdminBadge[] = badgesSnap.docs.map((d) => {
        const data = d.data();
        return {
          uid: d.id,
          displayName: String(data.displayName ?? 'KARVO Super Admin'),
          badge: 'GOLDEN_SUPER_ADMIN',
          active: Boolean(data.active),
          grantedAt: toIsoString(data.grantedAt),
        };
      });
      setSuperAdminBadges(badgesList);
    } catch {
      // Public badges collection may be empty on initial boot
    }
  }, []);

  // Hydrate Staff / Super Admin Firestore Collections (strictly gated by role)
  const loadStaffCollections = useCallback(
    async (role: SystemRole, uid: string) => {
      if (role !== 'SUPER_ADMIN' && role !== 'ADMIN' && role !== 'AGENT') return;

      // 1. Chats (AGENT + ADMIN + SUPER_ADMIN)
      try {
        const chatsSnap = await getDocs(query(collection(db, 'chats'), limit(60)));
        if (!chatsSnap.empty) {
          const remoteThreads: ChatThread[] = chatsSnap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              listingId: String(data.listingId ?? ''),
              dealerId: String(data.dealerId ?? ''),
              dealerUid: data.dealerUid,
              dealerName: data.dealerName,
              buyerUid: data.buyerUid,
              buyerName: String(data.buyerName ?? 'Buyer'),
              dealerUnavailable: Boolean(data.dealerUnavailable),
              supportStatus: data.supportStatus ?? 'none',
              assignedAgentUid: data.assignedAgentUid,
              assignedAgentName: data.assignedAgentName,
              takenOverBySuperAdmin: Boolean(data.takenOverBySuperAdmin),
              messages: [],
              updatedAt: toIsoString(data.updatedAt),
              unreadCount: Number(data.unreadCount ?? 0),
            };
          });
          setThreads((prev) => {
            const map = new Map<string, ChatThread>(prev.map((t) => [t.id, t]));
            remoteThreads.forEach((rt) => {
              const existing = map.get(rt.id);
              map.set(rt.id, {
                ...rt,
                messages: existing?.messages ?? [],
              });
            });
            return Array.from(map.values());
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'chats');
      }

      if (role !== 'SUPER_ADMIN' && role !== 'ADMIN') return;

      // 2. All Vehicles (including PENDING_REVIEW, REJECTED, NEEDS_CORRECTION, SUSPENDED)
      try {
        const allVehiclesSnap = await getDocs(query(collection(db, 'vehicles'), limit(100)));
        if (!allVehiclesSnap.empty) {
          const remoteAll: CarListing[] = allVehiclesSnap.docs.map((d) => {
            const data = d.data();
            return {
              ...(data as unknown as CarListing),
              id: d.id,
              createdAt: toIsoString(data.createdAt),
            };
          });
          setListings((prev) => {
            const map = new Map<string, CarListing>(prev.map((l) => [l.id, l]));
            remoteAll.forEach((v) => map.set(v.id, v));
            return Array.from(map.values());
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'vehicles');
      }

      // 3. Users
      try {
        const usersSnap = await getDocs(query(collection(db, 'users'), limit(250)));
        const list: UserAccountRecord[] = usersSnap.docs
          .map((d): UserAccountRecord => {
            const data = d.data();
            return {
              uid: d.id,
              name: String(data.name ?? 'User'),
              email: String(data.email ?? ''),
              role: (data.role as SystemRole) ?? 'BUYER',
              status: data.status === 'suspended' ? 'suspended' : 'active',
              verified: Boolean(data.verified),
              emailVerified: Boolean(data.emailVerified ?? data.verified),
              authProvider: typeof data.authProvider === 'string' ? data.authProvider : undefined,
              dealerId: data.dealerId,
              preferredLocations: data.preferredLocations,
              preferredBudget: data.preferredBudget,
              favouriteBrands: data.favouriteBrands,
              avatarUrl: data.avatarUrl,
              createdAt: toIsoString(data.createdAt),
              updatedAt: toIsoString(data.updatedAt),
            };
          })
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setUserAccounts(list);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'users');
        if (!isOfflineFirestoreError(err)) {
          setToastMessage('Could not load user directory from database.');
        }
      }

      // 4. Buyer Uploads
      try {
        const uploadsSnap = await getDocs(query(collection(db, 'buyer_uploads'), limit(100)));
        if (!uploadsSnap.empty) {
          const list: BuyerUploadRecord[] = uploadsSnap.docs.map((d) => {
            const data = d.data();
            return {
              ...(data as unknown as BuyerUploadRecord),
              id: d.id,
              createdAt: toIsoString(data.createdAt),
              updatedAt: toIsoString(data.updatedAt),
            };
          });
          setBuyerUploads((prev) => {
            const map = new Map(prev.map((u) => [u.id, u]));
            list.forEach((u) => map.set(u.id, u));
            return Array.from(map.values());
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'buyer_uploads');
      }

      // 5. Offers
      try {
        const offersSnap = await getDocs(query(collection(db, 'offers'), limit(100)));
        if (!offersSnap.empty) {
          const list: OfferRecord[] = offersSnap.docs.map((d) => {
            const data = d.data();
            return {
              ...(data as unknown as OfferRecord),
              id: d.id,
              createdAt: toIsoString(data.createdAt),
              updatedAt: toIsoString(data.updatedAt),
              acceptedAt: data.acceptedAt ? toIsoString(data.acceptedAt) : undefined,
            };
          });
          setOffers((prev) => {
            const map = new Map(prev.map((o) => [o.id, o]));
            list.forEach((o) => map.set(o.id, o));
            return Array.from(map.values());
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'offers');
      }

      // 6. Admin Notifications
      try {
        const notifSnap = await getDocs(
          query(collection(db, 'admin_notifications'), orderBy('createdAt', 'desc'), limit(50))
        );
        if (!notifSnap.empty) {
          const list: AdminNotification[] = notifSnap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              type: data.type,
              title: String(data.title ?? ''),
              message: String(data.message ?? ''),
              relatedId: data.relatedId,
              read: Boolean(data.read),
              createdAt: toIsoString(data.createdAt),
            };
          });
          setAdminNotifications((prev) => {
            const map = new Map(prev.map((n) => [n.id, n]));
            list.forEach((n) => map.set(n.id, n));
            return Array.from(map.values()).sort(
              (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            );
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'admin_notifications');
      }

      // 7. Reports
      try {
        const reportsSnap = await getDocs(query(collection(db, 'reports'), limit(50)));
        if (!reportsSnap.empty) {
          const list: ListingReport[] = reportsSnap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              listingId: String(data.listingId ?? ''),
              reporterUid: data.reporterUid,
              reason: String(data.reason ?? ''),
              details: String(data.details ?? ''),
              status: data.status ?? 'OPEN',
              createdAt: toIsoString(data.createdAt),
            };
          });
          setReports((prev) => {
            const map = new Map(prev.map((r) => [r.id, r]));
            list.forEach((r) => map.set(r.id, r));
            return Array.from(map.values());
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'reports');
      }

      // SUPER_ADMIN EXCLUSIVE COLLECTIONS (Never fetched by ordinary ADMIN!)
      if (role !== 'SUPER_ADMIN') return;

      // 8. Admin & Agent RBAC Assignments
      try {
        const rolesSnap = await getDocs(query(collection(db, 'admin_roles'), limit(50)));
        const list: AdminRoleAssignment[] = rolesSnap.docs.map((d) => {
          const data = d.data();
          const parsedRole: AdminRoleAssignment['role'] =
            data.role === 'SUPER_ADMIN'
              ? 'SUPER_ADMIN'
              : data.role === 'ADMIN'
              ? 'ADMIN'
              : 'AGENT';
          return {
            uid: d.id,
            email: String(data.email ?? ''),
            name: String(data.name ?? ''),
            role: parsedRole,
            permissions: Array.isArray(data.permissions) ? data.permissions : [],
            status: data.status === 'revoked' ? 'revoked' : 'active',
            assignedByUid: String(data.assignedByUid ?? uid),
            createdAt: toIsoString(data.createdAt),
            updatedAt: toIsoString(data.updatedAt),
          };
        });
        setAdminRoleAssignments(list);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'admin_roles');
      }

      // 9. Private Dealer KYC Verifications
      try {
        const kycSnap = await getDocs(query(collection(db, 'dealer_verifications'), limit(150)));
        const list: DealerVerificationRecord[] = kycSnap.docs.map((d) => {
          const data = d.data();
          return {
            ...(data as unknown as DealerVerificationRecord),
            id: d.id,
            submittedAt: toIsoString(data.submittedAt),
            updatedAt: toIsoString(data.updatedAt),
          };
        });
        setDealerVerifications((prev) => {
          const map = new Map(prev.map((v) => [v.id, v]));
          list.forEach((v) => map.set(v.id, v));
          return Array.from(map.values());
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'dealer_verifications');
      }

      // 10. Immutable Audit Logs
      try {
        const logsSnap = await getDocs(
          query(collection(db, 'audit_logs'), orderBy('createdAt', 'desc'), limit(100))
        );
        const list: AuditLogEntry[] = logsSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            actorUid: String(data.actorUid ?? ''),
            actorEmail: String(data.actorEmail ?? ''),
            actorRole: data.actorRole,
            action: String(data.action ?? ''),
            targetType: String(data.targetType ?? ''),
            targetId: String(data.targetId ?? ''),
            summary: String(data.summary ?? ''),
            createdAt: toIsoString(data.createdAt),
          };
        });
        setAuditLogs((prev) => {
          const map = new Map(prev.map((l) => [l.id, l]));
          list.forEach((l) => map.set(l.id, l));
          return Array.from(map.values()).sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'audit_logs');
      }
    },
    []
  );

  const refreshStaffData = useCallback(async () => {
    if (!firebaseUser || !accountUser) return;
    await loadStaffCollections(accountUser.systemRole, firebaseUser.uid);
    setToastMessage('Dashboard synced with Firebase');
  }, [firebaseUser, accountUser, loadStaffCollections]);

  const ensureUserDocument = useCallback(
    async (user: User, roleOverride: 'BUYER' | 'DEALER' = 'BUYER'): Promise<Record<string, unknown> | null> => {
      const userRef = doc(db, 'users', user.uid);
      const authProvider = user.providerData?.[0]?.providerId || 'password';
      const attempt = async (): Promise<Record<string, unknown> | null> => {
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          const existingData = userSnap.data();
          if (
            Boolean(existingData.emailVerified) !== Boolean(user.emailVerified) ||
            !existingData.authProvider
          ) {
            void updateDoc(userRef, {
              emailVerified: Boolean(user.emailVerified),
              authProvider,
              updatedAt: serverTimestamp(),
            }).catch(() => {});
          }
          return {
            ...existingData,
            emailVerified: Boolean(user.emailVerified),
            authProvider: existingData.authProvider ?? authProvider,
          };
        }
        const rawName = user.displayName || user.email?.split('@')[0] || 'KARVO User';
        const defaultName = rawName.trim() || 'KARVO User';
        const initialPayload = {
          uid: user.uid,
          name: defaultName.slice(0, 120),
          firstName: defaultName.split(' ')[0] || defaultName,
          lastName: defaultName.split(' ').slice(1).join(' '),
          email: (user.email || 'Karvogroup@outlook.com').slice(0, 180),
          role: roleOverride,
          status: 'active',
          verified: false,
          emailVerified: Boolean(user.emailVerified),
          authProvider,
          preferredLocations: ['Lagos', 'Abuja'],
          preferredBudget: '₦15M – ₦30M',
          favouriteBrands: ['Mercedes-Benz'],
          ...(user.photoURL ? { avatarUrl: user.photoURL.slice(0, 12000) } : {}),
          twoFactorEnabled: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(userRef, initialPayload);
        return initialPayload;
      };

      try {
        return await attempt();
      } catch (firstErr) {
        if (isOfflineFirestoreError(firstErr)) {
          await new Promise((resolve) => window.setTimeout(resolve, 900));
          try {
            return await attempt();
          } catch (retryErr) {
            handleFirestoreError(retryErr, OperationType.WRITE, `users/${user.uid}`);
            return null;
          }
        }
        handleFirestoreError(firstErr, OperationType.WRITE, `users/${user.uid}`);
        return null;
      }
    },
    []
  );

  // Handle Google Redirect sign-in completion, browser back/forward history, and Firebase Auth email links (?mode=...&oobCode=...)
  useEffect(() => {
    let active = true;

    void consumeGoogleRedirectResult()
      .then((redirectUser) => {
        if (!active || !redirectUser) return;
        setLoginModalOpen(false);
        setToastMessage(`Signed in with Google as ${redirectUser.displayName || redirectUser.email}`);
      })
      .catch((err) => {
        if (!active) return;
        setToastMessage(mapFirebaseAuthError(err));
      });

    if (typeof window !== 'undefined') {
      const searchParams = new URLSearchParams(window.location.search);
      const mode = searchParams.get('mode');
      const oobCode = searchParams.get('oobCode');

      if (mode === 'verifyEmail' && oobCode) {
        void applyEmailVerificationCode(oobCode)
          .then(async () => {
            if (!active) return;
            const current = auth.currentUser;
            if (current) {
              setAccountUser((prev) => (prev ? { ...prev, emailVerified: true } : prev));
              await updateDoc(doc(db, 'users', current.uid), {
                emailVerified: true,
                updatedAt: serverTimestamp(),
              }).catch(() => {});
              setViewState('dashboard');
              window.history.replaceState({}, '', '/dashboard');
            } else {
              setAuthScreenModeState('login');
              setViewState('auth');
              window.history.replaceState({}, '', '/login');
            }
            setToastMessage('Email address verified successfully!');
          })
          .catch((err) => {
            if (!active) return;
            setAuthScreenModeState('verify_email');
            setViewState('auth');
            setToastMessage(mapFirebaseAuthError(err, 'Verification link is invalid or expired.'));
          });
      } else if (mode === 'resetPassword' && oobCode) {
        void verifyResetCode(oobCode)
          .then((targetEmail) => {
            if (!active) return;
            setResetOobCode(oobCode);
            setResetEmailTarget(targetEmail);
            setAuthScreenModeState('reset_confirm');
            setViewState('auth');
            window.history.replaceState({}, '', '/reset-password');
          })
          .catch((err) => {
            if (!active) return;
            setAuthScreenModeState('forgot');
            setViewState('auth');
            setToastMessage(mapFirebaseAuthError(err, 'Password reset link is invalid or expired.'));
          });
      }

      const handlePopState = () => {
        const parsed = parseRouteFromLocation();
        setViewState(parsed.view);
        if (parsed.authMode) setAuthScreenModeState(parsed.authMode);
        if (parsed.carId) setSelectedCarId(parsed.carId);
        if (parsed.dealerId) setSelectedDealerId(parsed.dealerId);
        if (parsed.buyerName) setSelectedBuyerName(parsed.buyerName);
      };
      window.addEventListener('popstate', handlePopState);
      return () => {
        active = false;
        window.removeEventListener('popstate', handlePopState);
      };
    }

    return () => {
      active = false;
    };
  }, []);

  // Firebase Auth Subscription — verifies identity & server-authoritative role on every session
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        selfHealUidRef.current = null;
        setAccountUser(null);
        setAuthReady(true);
        void loadPublicData();
        return;
      }

      try {
        const isOwnerAccount =
          Boolean(user.emailVerified) &&
          user.email?.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();

        // Check /admin_roles/{uid} for SUPER_ADMIN / ADMIN / AGENT role
        let assignedRole: AdminRoleAssignment | null = null;
        if (!isOwnerAccount && user.emailVerified) {
          try {
            const roleSnap = await getDoc(doc(db, 'admin_roles', user.uid));
            if (roleSnap.exists() && roleSnap.data().status === 'active') {
              const rd = roleSnap.data();
              const parsedRole: AdminRoleAssignment['role'] =
                rd.role === 'SUPER_ADMIN'
                  ? 'SUPER_ADMIN'
                  : rd.role === 'ADMIN'
                  ? 'ADMIN'
                  : 'AGENT';
              assignedRole = {
                uid: user.uid,
                email: String(rd.email ?? user.email ?? ''),
                name: String(rd.name ?? user.displayName ?? 'KARVO Staff'),
                role: parsedRole,
                permissions: Array.isArray(rd.permissions) ? rd.permissions : [],
                status: 'active',
                assignedByUid: String(rd.assignedByUid ?? ''),
                createdAt: toIsoString(rd.createdAt),
                updatedAt: toIsoString(rd.updatedAt),
              };
            }
          } catch (roleErr) {
            handleFirestoreError(roleErr, OperationType.GET, `admin_roles/${user.uid}`);
          }
        }

        // Load or initialize /users/{uid}
        let userDocData: Record<string, unknown> | null = null;
        if (signupInFlightRef.current !== user.email?.toLowerCase()) {
          userDocData = await ensureUserDocument(user);
        } else {
          try {
            const snap = await getDoc(doc(db, 'users', user.uid));
            if (snap.exists()) userDocData = snap.data();
          } catch {
            // Signup flow writes /users/{uid} directly
          }
        }

        const resolvedSystemRole: SystemRole = isOwnerAccount
          ? 'SUPER_ADMIN'
          : assignedRole
          ? assignedRole.role
          : userDocData?.role === 'DEALER'
          ? 'DEALER'
          : 'BUYER';

        const accountStatus: 'active' | 'suspended' =
          !isOwnerAccount && userDocData?.status === 'suspended' ? 'suspended' : 'active';

        if (accountStatus === 'suspended') {
          await logoutUser();
          setAccountUser(null);
          setViewState('landing');
          setToastMessage('This account is suspended. Contact KARVO Support.');
          setAuthReady(true);
          return;
        }

        const displayName = String(
          userDocData?.name || user.displayName || user.email?.split('@')[0] || 'KARVO Member'
        );

        // Keep root company owner marked as SUPER_ADMIN with golden badge
        if (isOwnerAccount && user.emailVerified) {
          if (userDocData && (userDocData.role !== 'SUPER_ADMIN' || !userDocData.verified)) {
            void updateDoc(doc(db, 'users', user.uid), {
              role: 'SUPER_ADMIN',
              verified: true,
              emailVerified: true,
              updatedAt: serverTimestamp(),
            }).catch(() => {});
          }
          void setDoc(doc(db, 'super_admin_badges', user.uid), {
            uid: user.uid,
            displayName: displayName.slice(0, 120),
            badge: 'GOLDEN_SUPER_ADMIN',
            active: true,
            grantedAt: serverTimestamp(),
          }).catch(() => {});
        }

        const nameParts = displayName.split(' ');
        const authProvider = user.providerData?.[0]?.providerId || 'password';
        const profile: AccountProfile = {
          uid: user.uid,
          name: displayName,
          firstName: String(userDocData?.firstName ?? nameParts[0] ?? displayName),
          lastName: String(userDocData?.lastName ?? nameParts.slice(1).join(' ')),
          email: user.email || String(userDocData?.email ?? ''),
          avatarUrl: (userDocData?.avatarUrl as string) || user.photoURL || undefined,
          preferredLocations: (userDocData?.preferredLocations as string[]) ?? ['Lagos', 'Abuja'],
          preferredBudget: (userDocData?.preferredBudget as string) ?? '₦15M – ₦30M',
          favouriteBrands: (userDocData?.favouriteBrands as string[]) ?? ['Mercedes-Benz'],
          notifications: {
            messages: true,
            priceDrops: true,
            savedSearches: true,
            communityReplies: true,
          },
          twoFactorEnabled: Boolean(userDocData?.twoFactorEnabled ?? true),
          role: resolvedSystemRole === 'DEALER' ? 'dealer' : 'buyer',
          systemRole: resolvedSystemRole,
          accountStatus,
          adminPermissions: assignedRole?.permissions ?? [],
          isFirebaseAuth: true,
          emailVerified: Boolean(user.emailVerified),
          authProvider,
          verified:
            isOwnerAccount ||
            resolvedSystemRole === 'SUPER_ADMIN' ||
            Boolean(userDocData?.verified),
          dealerId: userDocData?.dealerId as string | undefined,
        };

        setAccountUser(profile);
        setAuthReady(true);
        await loadPublicData(user.uid);
        await loadStaffCollections(resolvedSystemRole, user.uid);
      } catch (err) {
        console.error('Auth hydration error:', err);
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, [loadPublicData, loadStaffCollections, ensureUserDocument]);

  // Live role listener so a promoted user immediately receives Super Admin / Staff access
  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified) return;
    if (firebaseUser.email?.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()) return;

    const unsubscribeRole = onSnapshot(
      doc(db, 'admin_roles', firebaseUser.uid),
      (snap) => {
        if (!snap.exists() || snap.data().status !== 'active') {
          setAccountUser((prev) => {
            if (!prev) return prev;
            if (
              prev.systemRole === 'SUPER_ADMIN' ||
              prev.systemRole === 'ADMIN' ||
              prev.systemRole === 'AGENT'
            ) {
              return {
                ...prev,
                systemRole: prev.role === 'dealer' ? 'DEALER' : 'BUYER',
                adminPermissions: [],
                verified: prev.role === 'dealer' ? prev.verified : false,
              };
            }
            return prev;
          });
          return;
        }
        const rd = snap.data();
        const nextRole: SystemRole =
          rd.role === 'SUPER_ADMIN'
            ? 'SUPER_ADMIN'
            : rd.role === 'ADMIN'
            ? 'ADMIN'
            : 'AGENT';
        const nextPerms: AdminPermission[] = Array.isArray(rd.permissions) ? rd.permissions : [];

        setAccountUser((prev) => {
          if (!prev) return prev;
          if (prev.systemRole === nextRole) return prev;
          return {
            ...prev,
            systemRole: nextRole,
            adminPermissions: nextPerms,
            verified: nextRole === 'SUPER_ADMIN' ? true : prev.verified,
          };
        });
        void loadStaffCollections(nextRole, firebaseUser.uid);
      },
      () => {
        // Ignore transient permission snapshot errors on signout
      }
    );
    return unsubscribeRole;
  }, [firebaseUser, loadStaffCollections]);

  // Live current user /users/{uid} sync so role upgrades, dealerId, and suspension apply immediately
  useEffect(() => {
    if (!firebaseUser) return;
    const isOwnerAccount =
      Boolean(firebaseUser.emailVerified) &&
      firebaseUser.email?.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();

    const unsubscribeUser = onSnapshot(
      doc(db, 'users', firebaseUser.uid),
      (snap) => {
        if (!snap.exists()) {
          if (
            !snap.metadata.fromCache &&
            signupInFlightRef.current !== firebaseUser.email?.toLowerCase() &&
            selfHealUidRef.current !== firebaseUser.uid
          ) {
            selfHealUidRef.current = firebaseUser.uid;
            void ensureUserDocument(firebaseUser);
          }
          return;
        }
        const data = snap.data();
        if (!isOwnerAccount && data.status === 'suspended') {
          void logoutUser();
          setAccountUser(null);
          setViewState('landing');
          setToastMessage('This account is suspended. Contact KARVO Support.');
          return;
        }
        setAccountUser((prev) => {
          if (!prev) return prev;
          const nextName = String(data.name ?? prev.name);
          const parts = nextName.split(' ');
          const isElevatedStaff =
            prev.systemRole === 'SUPER_ADMIN' ||
            prev.systemRole === 'ADMIN' ||
            prev.systemRole === 'AGENT';
          const nextSystemRole: SystemRole = isElevatedStaff
            ? prev.systemRole
            : data.role === 'DEALER'
            ? 'DEALER'
            : 'BUYER';
          return {
            ...prev,
            name: nextName,
            firstName: String(data.firstName ?? parts[0] ?? nextName),
            lastName: String(data.lastName ?? parts.slice(1).join(' ')),
            avatarUrl: typeof data.avatarUrl === 'string' ? data.avatarUrl : prev.avatarUrl,
            emailVerified: Boolean(firebaseUser.emailVerified || data.emailVerified),
            role: nextSystemRole === 'DEALER' ? 'dealer' : 'buyer',
            systemRole: nextSystemRole,
            verified: isElevatedStaff && prev.systemRole === 'SUPER_ADMIN' ? true : Boolean(data.verified ?? prev.verified),
            dealerId: (data.dealerId as string | undefined) ?? prev.dealerId,
            accountStatus: data.status === 'suspended' && !isOwnerAccount ? 'suspended' : 'active',
          };
        });
      },
      () => {
        // Ignore transient permission errors on signout
      }
    );
    return unsubscribeUser;
  }, [firebaseUser, ensureUserDocument]);

  // Real-time Super Admin / Admin visibility into every newly created account, KYC, role, and alert
  useEffect(() => {
    if (!firebaseUser || !isAdminOrAbove) return;

    const unsubscribers: (() => void)[] = [];

    unsubscribers.push(
      onSnapshot(
        query(collection(db, 'users'), limit(250)),
        (snap) => {
          const list: UserAccountRecord[] = snap.docs
            .map((d): UserAccountRecord => {
              const data = d.data();
              return {
                uid: d.id,
                name: String(data.name ?? 'User'),
                email: String(data.email ?? ''),
                role: (data.role as SystemRole) ?? 'BUYER',
                status: data.status === 'suspended' ? 'suspended' : 'active',
                verified: Boolean(data.verified),
                emailVerified: Boolean(data.emailVerified ?? data.verified),
                authProvider: typeof data.authProvider === 'string' ? data.authProvider : undefined,
                dealerId: data.dealerId,
                preferredLocations: data.preferredLocations,
                preferredBudget: data.preferredBudget,
                favouriteBrands: data.favouriteBrands,
                avatarUrl: data.avatarUrl,
                createdAt: toIsoString(data.createdAt),
                updatedAt: toIsoString(data.updatedAt),
              };
            })
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          setUserAccounts(list);
        },
        (err) => {
          handleFirestoreError(err, OperationType.LIST, 'users');
          if (!isOfflineFirestoreError(err)) {
            setToastMessage('Unable to stream registered accounts. Tap Sync to retry.');
          }
        }
      )
    );

    unsubscribers.push(
      onSnapshot(
        query(collection(db, 'admin_notifications'), orderBy('createdAt', 'desc'), limit(50)),
        (snap) => {
          const list: AdminNotification[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              type: data.type,
              title: String(data.title ?? ''),
              message: String(data.message ?? ''),
              relatedId: data.relatedId,
              read: Boolean(data.read),
              createdAt: toIsoString(data.createdAt),
            };
          });
          setAdminNotifications(list);
        },
        (err) => {
          handleFirestoreError(err, OperationType.LIST, 'admin_notifications');
        }
      )
    );

    if (isSuperAdmin) {
      unsubscribers.push(
        onSnapshot(
          query(collection(db, 'dealer_verifications'), limit(150)),
          (snap) => {
            const list: DealerVerificationRecord[] = snap.docs
              .map((d) => {
                const data = d.data();
                return {
                  ...(data as unknown as DealerVerificationRecord),
                  id: d.id,
                  submittedAt: toIsoString(data.submittedAt),
                  updatedAt: toIsoString(data.updatedAt),
                };
              })
              .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
            setDealerVerifications((prev) => {
              const prevDocsById = new Map(prev.map((v) => [v.id, v.documents]));
              return list.map((v) => ({
                ...v,
                documents: v.documents ?? prevDocsById.get(v.id),
              }));
            });
          },
          (err) => {
            handleFirestoreError(err, OperationType.LIST, 'dealer_verifications');
          }
        )
      );

      unsubscribers.push(
        onSnapshot(
          query(collection(db, 'admin_roles'), limit(100)),
          (snap) => {
            const list: AdminRoleAssignment[] = snap.docs.map((d) => {
              const data = d.data();
              const parsedRole: AdminRoleAssignment['role'] =
                data.role === 'SUPER_ADMIN'
                  ? 'SUPER_ADMIN'
                  : data.role === 'ADMIN'
                  ? 'ADMIN'
                  : 'AGENT';
              return {
                uid: d.id,
                email: String(data.email ?? ''),
                name: String(data.name ?? ''),
                role: parsedRole,
                permissions: Array.isArray(data.permissions) ? data.permissions : [],
                status: data.status === 'revoked' ? 'revoked' : 'active',
                assignedByUid: String(data.assignedByUid ?? firebaseUser.uid),
                createdAt: toIsoString(data.createdAt),
                updatedAt: toIsoString(data.updatedAt),
              };
            });
            setAdminRoleAssignments(list);
          },
          (err) => {
            handleFirestoreError(err, OperationType.LIST, 'admin_roles');
          }
        )
      );
    }

    return () => {
      unsubscribers.forEach((unsub) => unsub());
    };
  }, [firebaseUser, isAdminOrAbove, isSuperAdmin]);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        listings,
        dealers,
        savedIds,
        compareIds,
        savedSearches,
        threads,
        posts,
        reports,
        buyerUploads,
        offers,
        adminNotifications,
        auditLogs,
        platformSettings,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    listings,
    dealers,
    savedIds,
    compareIds,
    savedSearches,
    threads,
    posts,
    reports,
    buyerUploads,
    offers,
    adminNotifications,
    auditLogs,
    platformSettings,
  ]);

  const openAuthModal = (
    mode: AuthScreenMode = 'login',
    role: 'buyer' | 'dealer' = 'buyer'
  ) => {
    setAuthScreenModeState(mode);
    setAuthModalPreset({
      mode: mode === 'signup' ? 'signup' : 'login',
      role,
    });
    setLoginModalOpen(true);
  };

  const persistDealerKycRecords = async (params: {
    user: User;
    dealershipName: string;
    contactEmail: string;
    dealerKyc: DealerKycProfile;
  }): Promise<{ dealerId: string; appId: string }> => {
    const { user, dealershipName, contactEmail, dealerKyc } = params;
    const finalName = dealershipName.trim().slice(0, 140) || 'Dealership Account';
    const createdDealerId = `dealer-${Date.now()}`;
    const formattedCac = dealerKyc.cacNumber.toUpperCase().startsWith(dealerKyc.cacType)
      ? dealerKyc.cacNumber.toUpperCase()
      : `${dealerKyc.cacType}-${dealerKyc.cacNumber.replace(/^(RC|BN)-?/i, '')}`;

    const newDealer: DealerProfile = {
      id: createdDealerId,
      ownerUid: user.uid,
      name: finalName,
      location: `${dealerKyc.showroomAddress}, ${dealerKyc.city}, ${dealerKyc.state}`,
      city: dealerKyc.city,
      verified: false,
      status: 'PENDING',
      cacNumber: formattedCac,
      rating: 5.0,
      reviewCount: 0,
      closedSales: 0,
      avgResponseMinutes: 10,
      rank: dealers.length + 1,
      memberSince: String(new Date().getFullYear()),
      planTier: 'Verified Dealer',
      phoneVerified: true,
      idVerified: false,
      businessProofVerified: false,
      bio: `${finalName} submitted Nigerian KYC documentation (${formattedCac}) in ${dealerKyc.city}, ${dealerKyc.state} and is pending Super Admin verification.`,
    };
    setDealers((prev) => [newDealer, ...prev]);

    const appId = `kyc-${Date.now()}`;
    const docs: PrivateKycDocument[] = [];
    if (dealerKyc.cacDocName) {
      docs.push({
        id: `doc-cac-${Date.now()}`,
        ownerUid: user.uid,
        docCategory: 'CAC_CERTIFICATE',
        fileName: dealerKyc.cacDocName,
        mimeType: dealerKyc.cacDocName.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg',
        previewData: dealerKyc.cacDocData,
        uploadedAt: new Date().toISOString(),
      });
    }
    if (dealerKyc.govIdDocName) {
      docs.push({
        id: `doc-id-${Date.now() + 1}`,
        ownerUid: user.uid,
        docCategory: 'DIRECTOR_GOV_ID',
        fileName: dealerKyc.govIdDocName,
        mimeType: dealerKyc.govIdDocName.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg',
        previewData: dealerKyc.govIdDocData,
        uploadedAt: new Date().toISOString(),
      });
    }
    if (dealerKyc.utilityDocName) {
      docs.push({
        id: `doc-util-${Date.now() + 2}`,
        ownerUid: user.uid,
        docCategory: 'SHOWROOM_UTILITY',
        fileName: dealerKyc.utilityDocName,
        mimeType: dealerKyc.utilityDocName.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg',
        previewData: dealerKyc.utilityDocData,
        uploadedAt: new Date().toISOString(),
      });
    }

    const verificationRecord: DealerVerificationRecord = {
      id: appId,
      dealerId: createdDealerId,
      ownerUid: user.uid,
      dealershipName: finalName,
      directorName: dealerKyc.directorName,
      email: contactEmail || user.email || 'compliance@dealer.ng',
      phone: dealerKyc.phone,
      cacType: dealerKyc.cacType,
      cacNumber: formattedCac,
      nin: dealerKyc.nin,
      govIdType: dealerKyc.govIdType,
      govIdNumber: dealerKyc.govIdNumber,
      tin: dealerKyc.tin,
      scumlNumber: dealerKyc.scumlNumber,
      state: dealerKyc.state,
      city: dealerKyc.city,
      showroomAddress: dealerKyc.showroomAddress,
      cacDocName: dealerKyc.cacDocName,
      govIdDocName: dealerKyc.govIdDocName,
      utilityDocName: dealerKyc.utilityDocName,
      status: 'PENDING',
      history: [
        {
          status: 'PENDING',
          note: 'Dealer KYC application & Nigerian compliance documents submitted for Super Admin review.',
          actorEmail: contactEmail || user.email || 'applicant',
          timestamp: new Date().toISOString(),
        },
      ],
      documents: docs,
      submittedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setDealerVerifications((prev) => [verificationRecord, ...prev]);

    try {
      await setDoc(doc(db, 'dealers', createdDealerId), {
        id: createdDealerId,
        ownerUid: user.uid,
        name: finalName.slice(0, 140),
        location: newDealer.location.slice(0, 240),
        city: dealerKyc.city.slice(0, 80),
        verified: false,
        cacNumber: formattedCac.slice(0, 40),
        status: 'PENDING',
        rating: 5.0,
        reviewCount: 0,
        closedSales: 0,
        avgResponseMinutes: 10,
        rank: dealers.length + 1,
        memberSince: newDealer.memberSince,
        planTier: 'Verified Dealer',
        phoneVerified: true,
        idVerified: false,
        businessProofVerified: false,
        bio: newDealer.bio,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'dealer_verifications', appId), {
        id: appId,
        dealerId: createdDealerId,
        ownerUid: user.uid,
        dealershipName: finalName.slice(0, 140),
        directorName: dealerKyc.directorName.slice(0, 120),
        email: (contactEmail || user.email || '').slice(0, 180),
        phone: dealerKyc.phone.slice(0, 40),
        cacType: dealerKyc.cacType,
        cacNumber: formattedCac.slice(0, 40),
        nin: dealerKyc.nin.slice(0, 20),
        govIdType: dealerKyc.govIdType.slice(0, 60),
        ...(dealerKyc.govIdNumber ? { govIdNumber: dealerKyc.govIdNumber.slice(0, 60) } : {}),
        ...(dealerKyc.tin ? { tin: dealerKyc.tin.slice(0, 40) } : {}),
        ...(dealerKyc.scumlNumber ? { scumlNumber: dealerKyc.scumlNumber.slice(0, 40) } : {}),
        state: dealerKyc.state.slice(0, 60),
        city: dealerKyc.city.slice(0, 80),
        showroomAddress: dealerKyc.showroomAddress.slice(0, 240),
        ...(dealerKyc.cacDocName ? { cacDocName: dealerKyc.cacDocName.slice(0, 180) } : {}),
        ...(dealerKyc.govIdDocName ? { govIdDocName: dealerKyc.govIdDocName.slice(0, 180) } : {}),
        ...(dealerKyc.utilityDocName ? { utilityDocName: dealerKyc.utilityDocName.slice(0, 180) } : {}),
        status: 'PENDING',
        history: verificationRecord.history,
        submittedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      for (const d of docs) {
        await setDoc(doc(db, 'dealer_verifications', appId, 'private_documents', d.id), {
          id: d.id,
          ownerUid: user.uid,
          docCategory: d.docCategory,
          fileName: d.fileName.slice(0, 180),
          mimeType: d.mimeType.slice(0, 80),
          ...(d.previewData ? { previewData: d.previewData.slice(0, 240000) } : {}),
          uploadedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `dealer_verifications/${appId}`);
    }

    await pushAdminNotification({
      type: 'DEALER_KYC_SUBMITTED',
      title: `New Dealer KYC: ${finalName}`,
      message: `${finalName} (${formattedCac}) submitted Nigerian KYC documents from ${dealerKyc.city}, ${dealerKyc.state}.`,
      relatedId: appId,
    });

    return { dealerId: createdDealerId, appId };
  };

  const signInWithGoogle = async (options?: {
    keepModalOpen?: boolean;
    rememberMe?: boolean;
  }): Promise<User | null> => {
    try {
      const outcome = await loginWithGoogle(options?.rememberMe ?? true);
      if (outcome.status === 'redirecting') {
        showToast('Redirecting to Google Sign-In...');
        return null;
      }
      const user = outcome.user;
      if (!options?.keepModalOpen) {
        setLoginModalOpen(false);
        if (view === 'auth') {
          setViewState('dashboard');
          pushPath('dashboard');
        }
        if (user.emailVerified && user.email?.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()) {
          showToast('Signed in as KARVO Super Admin (Company Owner)');
        } else {
          showToast(`Signed in with Google as ${user.displayName || user.email}`);
        }
      } else {
        showToast(`Google account connected: ${user.email}. Complete your Dealer KYC steps.`);
      }
      return user;
    } catch (err) {
      showToast(mapFirebaseAuthError(err));
      return null;
    }
  };

  const signUpWithEmail: MarketplaceContextValue['signUpWithEmail'] = async ({
    name,
    email,
    password,
    role,
    rememberMe = true,
    dealerKyc,
  }) => {
    const cleanEmail = email.trim();
    const cleanName = (name.trim() || formatNameFallback(cleanEmail)).slice(0, 120);
    signupInFlightRef.current = cleanEmail.toLowerCase();

    try {
      const user = await registerWithEmail({
        name: cleanName,
        email: cleanEmail,
        password,
        rememberMe,
      });

      const parts = cleanName.split(' ');
      const firstName = parts[0] || cleanName;
      const lastName = parts.slice(1).join(' ');
      const targetRole: SystemRole = role === 'dealer' ? 'DEALER' : 'BUYER';

      // Create /users/{uid} immediately so Super Admin sees the new account in real time
      const userPayload = {
        uid: user.uid,
        name: cleanName,
        firstName,
        lastName,
        email: cleanEmail.slice(0, 180),
        role: targetRole,
        status: 'active',
        verified: false,
        emailVerified: Boolean(user.emailVerified),
        authProvider: 'password',
        preferredLocations: dealerKyc ? [dealerKyc.city] : ['Lagos', 'Abuja'],
        preferredBudget: '₦15M – ₦30M',
        favouriteBrands: ['Mercedes-Benz'],
        twoFactorEnabled: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'users', user.uid), userPayload);
      } catch (firstWriteErr) {
        if (isOfflineFirestoreError(firstWriteErr)) {
          await new Promise((resolve) => window.setTimeout(resolve, 750));
          await setDoc(doc(db, 'users', user.uid), userPayload);
        } else {
          handleFirestoreError(firstWriteErr, OperationType.CREATE, `users/${user.uid}`);
          throw firstWriteErr;
        }
      }

      let resolvedDealerId: string | undefined;
      if (role === 'dealer' && dealerKyc) {
        const kycResult = await persistDealerKycRecords({
          user,
          dealershipName: cleanName,
          contactEmail: cleanEmail,
          dealerKyc,
        });
        resolvedDealerId = kycResult.dealerId;
        await updateDoc(doc(db, 'users', user.uid), {
          dealerId: resolvedDealerId,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }

      const profile: AccountProfile = {
        uid: user.uid,
        name: cleanName,
        firstName,
        lastName,
        email: cleanEmail,
        preferredLocations: dealerKyc ? [dealerKyc.city] : ['Lagos', 'Abuja'],
        preferredBudget: '₦15M – ₦30M',
        favouriteBrands: ['Mercedes-Benz'],
        notifications: {
          messages: true,
          priceDrops: true,
          savedSearches: true,
          communityReplies: true,
        },
        twoFactorEnabled: true,
        role,
        systemRole: targetRole,
        accountStatus: 'active',
        adminPermissions: [],
        isFirebaseAuth: true,
        emailVerified: Boolean(user.emailVerified),
        authProvider: 'password',
        verified: false,
        dealerId: resolvedDealerId,
        contact: dealerKyc?.phone,
        dealerKyc: dealerKyc ? { ...dealerKyc, kycStatus: 'pending_review' } : undefined,
      };
      setAccountUser(profile);
      setLoginModalOpen(false);
      setDashboardTab(role === 'dealer' ? 'verification' : 'saved');
      if (view === 'auth') {
        setViewState('dashboard');
        pushPath('dashboard');
      }
      showToast(
        role === 'dealer'
          ? `Dealer KYC submitted for ${cleanName}. Please verify your email address.`
          : `Welcome, ${cleanName}! Check your email for a verification link.`
      );
      return { ok: true, verificationSent: true };
    } catch (err) {
      return { ok: false, error: mapFirebaseAuthError(err) };
    } finally {
      signupInFlightRef.current = null;
    }
  };

  const signInWithEmail: MarketplaceContextValue['signInWithEmail'] = async (
    email,
    password,
    rememberMe = true
  ) => {
    try {
      const user = await loginWithEmail({ email, password, rememberMe });
      setLoginModalOpen(false);
      if (view === 'auth') {
        setViewState('dashboard');
        pushPath('dashboard');
      }
      showToast(`Welcome back, ${user.displayName || user.email || 'Member'}`);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: mapFirebaseAuthError(err) };
    }
  };

  const sendPasswordReset: MarketplaceContextValue['sendPasswordReset'] = async (email) => {
    try {
      await requestPasswordReset(email);
      showToast(`Password reset link sent to ${email.trim()}`);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: mapFirebaseAuthError(err) };
    }
  };

  const clearPasswordResetState = () => {
    setResetOobCode(null);
    setResetEmailTarget(null);
  };

  const confirmPasswordResetAction: MarketplaceContextValue['confirmPasswordResetAction'] = async (
    newPassword
  ) => {
    if (!resetOobCode) {
      return { ok: false, error: 'Missing password reset code. Request a new reset link.' };
    }
    try {
      await confirmResetPassword(resetOobCode, newPassword);
      setResetOobCode(null);
      setResetEmailTarget(null);
      setAuthScreenModeState('login');
      pushPath('auth', { authMode: 'login' });
      showToast('Password updated! You can now sign in with your new password.');
      return { ok: true };
    } catch (err) {
      return { ok: false, error: mapFirebaseAuthError(err) };
    }
  };

  const resendVerificationEmail: MarketplaceContextValue['resendVerificationEmail'] = async () => {
    try {
      await sendVerificationEmailService();
      showToast(`Verification email sent to ${auth.currentUser?.email ?? 'your inbox'}`);
      return { ok: true };
    } catch (err) {
      const message = mapFirebaseAuthError(err);
      showToast(message);
      return { ok: false, error: message };
    }
  };

  const refreshEmailVerification: MarketplaceContextValue['refreshEmailVerification'] = async () => {
    try {
      const refreshed = await reloadCurrentUser();
      if (!refreshed) return false;
      const verifiedNow = Boolean(refreshed.emailVerified);
      setFirebaseUser(refreshed);
      setAccountUser((prev) => (prev ? { ...prev, emailVerified: verifiedNow } : prev));
      if (verifiedNow) {
        await updateDoc(doc(db, 'users', refreshed.uid), {
          emailVerified: true,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
        showToast('Email verified! Full KARVO account access active.');
      } else {
        showToast('Not verified yet. Open the link in your inbox or check Spam.');
      }
      return verifiedNow;
    } catch (err) {
      showToast(mapFirebaseAuthError(err));
      return false;
    }
  };

  const changePassword: MarketplaceContextValue['changePassword'] = async ({
    currentPassword,
    newPassword,
  }) => {
    try {
      await updateAccountPassword({ currentPassword, newPassword });
      showToast('Your password has been updated.');
      return { ok: true };
    } catch (err) {
      const message = mapFirebaseAuthError(err);
      showToast(message);
      return { ok: false, error: message };
    }
  };

  const completeDealerRegistration: MarketplaceContextValue['completeDealerRegistration'] = async ({
    dealershipName,
    contactEmail,
    dealerKyc,
  }) => {
    if (!firebaseUser) {
      return { ok: false, error: 'Please sign in with Google or create your credentials first.' };
    }
    const cleanName = dealershipName.trim().slice(0, 120) || 'Dealership Account';
    try {
      const { dealerId } = await persistDealerKycRecords({
        user: firebaseUser,
        dealershipName: cleanName,
        contactEmail: contactEmail || firebaseUser.email || '',
        dealerKyc,
      });

      const userRef = doc(db, 'users', firebaseUser.uid);
      const userSnap = await getDoc(userRef);
      const parts = cleanName.split(' ');
      if (userSnap.exists()) {
        await updateDoc(userRef, {
          name: cleanName,
          firstName: parts[0] || cleanName,
          lastName: parts.slice(1).join(' '),
          role: 'DEALER',
          dealerId,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(userRef, {
          uid: firebaseUser.uid,
          name: cleanName,
          firstName: parts[0] || cleanName,
          lastName: parts.slice(1).join(' '),
          email: (contactEmail || firebaseUser.email || 'Karvogroup@outlook.com').slice(0, 180),
          role: 'DEALER',
          status: 'active',
          verified: false,
          emailVerified: Boolean(firebaseUser.emailVerified),
          authProvider: firebaseUser.providerData?.[0]?.providerId || 'password',
          dealerId,
          preferredLocations: [dealerKyc.city],
          preferredBudget: '₦15M – ₦30M',
          favouriteBrands: ['Mercedes-Benz'],
          twoFactorEnabled: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      setAccountUser((prev) =>
        prev
          ? {
              ...prev,
              name: cleanName,
              role: 'dealer',
              systemRole: prev.systemRole === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : 'DEALER',
              dealerId,
              contact: dealerKyc.phone,
              dealerKyc: { ...dealerKyc, kycStatus: 'pending_review' },
            }
          : prev
      );
      setLoginModalOpen(false);
      setDashboardTab('verification');
      showToast(`Dealer KYC submitted for ${cleanName} (Pending Super Admin Review)`);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: mapFirebaseAuthError(err) };
    }
  };

  function formatNameFallback(emailVal: string): string {
    const local = emailVal.split('@')[0] || 'KARVO Member';
    return local
      .replace(/[._-]+/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ') || 'KARVO Member';
  }

  const signOutDemo = async () => {
    try {
      await logoutUser();
    } catch {
      // Ignore signOut error
    }
    setAccountUser(null);
    setViewState('landing');
    pushPath('landing');
    showToast('Signed out');
  };

  const updateAccountProfile = async (updates: Partial<AccountProfile>) => {
    // Strip security-sensitive fields so frontend updates can NEVER escalate roles or status
    const {
      role: _ignoredRole,
      systemRole: _ignoredSys,
      verified: _ignoredVerified,
      emailVerified: _ignoredEmailVerified,
      authProvider: _ignoredProvider,
      accountStatus: _ignoredStatus,
      adminPermissions: _ignoredPerms,
      uid: _ignoredUid,
      dealerId: _ignoredDealerId,
      isFirebaseAuth: _ignoredFb,
      ...safeUpdates
    } = updates;

    setAccountUser((prev) => {
      if (!prev) return prev;
      return { ...prev, ...safeUpdates };
    });

    if (firebaseUser) {
      try {
        await updateDoc(doc(db, 'users', firebaseUser.uid), {
          ...(safeUpdates.name ? { name: safeUpdates.name.slice(0, 120) } : {}),
          ...(safeUpdates.firstName !== undefined ? { firstName: safeUpdates.firstName } : {}),
          ...(safeUpdates.lastName !== undefined ? { lastName: safeUpdates.lastName } : {}),
          ...(safeUpdates.preferredLocations
            ? { preferredLocations: safeUpdates.preferredLocations.slice(0, 10) }
            : {}),
          ...(safeUpdates.preferredBudget ? { preferredBudget: safeUpdates.preferredBudget.slice(0, 60) } : {}),
          ...(safeUpdates.favouriteBrands
            ? { favouriteBrands: safeUpdates.favouriteBrands.slice(0, 12) }
            : {}),
          ...(safeUpdates.avatarUrl ? { avatarUrl: safeUpdates.avatarUrl.slice(0, 12000) } : {}),
          ...(safeUpdates.twoFactorEnabled !== undefined
            ? { twoFactorEnabled: safeUpdates.twoFactorEnabled }
            : {}),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
      }
    }
    showToast('Profile settings saved');
  };

  const deleteAccount: MarketplaceContextValue['deleteAccount'] = async (currentPassword) => {
    const uid = firebaseUser?.uid;
    if (!uid) {
      await signOutDemo();
      return { ok: true };
    }
    try {
      await deleteAuthenticatedUser(currentPassword);
      await deleteDoc(doc(db, 'users', uid)).catch(() => {});
      setAccountUser(null);
      setSavedIds([]);
      setSavedSearches([]);
      setViewState('landing');
      pushPath('landing');
      showToast('Your KARVO account has been permanently deleted');
      return { ok: true };
    } catch (err) {
      const msg = mapFirebaseAuthError(err);
      showToast(msg);
      return { ok: false, error: msg };
    }
  };

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3400);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const getDealerById = (id: string) => dealers.find((d) => d.id === id);

  const openCarDetail = (carId: string) => {
    setSelectedCarId(carId);
    setListings((prev) =>
      prev.map((item) => (item.id === carId ? { ...item, views: item.views + 1 } : item))
    );
    setViewState('detail');
    pushPath('detail', { carId });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openDealerProfile = (dealerId: string) => {
    setActiveCommunityPostId(null);
    setSelectedDealerId(dealerId);
    setViewState('dealer');
    pushPath('dealer', { dealerId });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openBuyerProfile = (buyerName: string) => {
    const clean = buyerName.trim() || 'Buyer';
    setActiveCommunityPostId(null);
    setSelectedBuyerName(clean);
    setViewState('buyer');
    pushPath('buyer', { buyerName: clean });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetFilters = () => setFilters(DEFAULT_FILTERS);

  // Public buyers only see APPROVED vehicles
  const publicListings = useMemo(
    () => listings.filter((car) => (car.moderationStatus ?? 'APPROVED') === 'APPROVED'),
    [listings]
  );

  const filteredListings = useMemo(
    () => filterAndSortListings(publicListings, filters, dealers),
    [publicListings, filters, dealers]
  );

  const toggleSaved = (carId: string) => {
    setSavedIds((prev) => {
      const exists = prev.includes(carId);
      const next = exists ? prev.filter((id) => id !== carId) : [carId, ...prev];
      showToast(exists ? 'Removed from saved cars' : 'Saved to your shortlist');
      return next;
    });
  };

  const saveCurrentSearch = (customLabel?: string) => {
    const parts: string[] = [];
    if (filters.location !== 'All') parts.push(filters.location);
    if (filters.make !== 'All') parts.push(filters.make);
    if (filters.model) parts.push(filters.model);
    if (filters.transmission !== 'All') parts.push(filters.transmission);
    if (filters.priceMax) parts.push(`≤ ₦${Math.round(Number(filters.priceMax) / 1_000_000)}M`);
    const label = customLabel?.trim() || (parts.length > 0 ? parts.join(' · ') : 'All Verified Vehicles');

    const newSearch: SavedSearch = {
      id: `ss-${Date.now()}`,
      label,
      filters: { ...filters },
      createdAt: new Date().toISOString(),
    };
    setSavedSearches((prev) => [newSearch, ...prev]);
    showToast('Search preset saved to Dashboard');
  };

  const applySavedSearch = (search: SavedSearch) => {
    setFilters({ ...search.filters });
    setViewState('marketplace');
    pushPath('marketplace');
    showToast(`Applied search: ${search.label}`);
  };

  const deleteSavedSearch = (id: string) => {
    setSavedSearches((prev) => prev.filter((item) => item.id !== id));
    showToast('Saved search removed');
  };

  const sendMessageOrOffer: MarketplaceContextValue['sendMessageOrOffer'] = ({
    listingId,
    dealerId,
    buyerName = accountUser?.name || 'You (Buyer)',
    text,
    offerAmountNgn,
    attachedListingId,
  }) => {
    const now = new Date().toISOString();
    const buyerUid = firebaseUser?.uid ?? sanitizeFirestoreId(buyerName.toLowerCase());
    const dealer = dealers.find((d) => d.id === dealerId);
    const car = listings.find((l) => l.id === listingId);
    const existing = threads.find((t) => t.listingId === listingId && t.dealerId === dealerId);

    const msgId = `msg-${Date.now()}`;
    const newMsg: ChatMessage = {
      id: msgId,
      senderRole: 'buyer',
      senderUid: buyerUid,
      senderName: buyerName,
      isKarvoSupport: false,
      text,
      attachedListingId,
      offerAmountNgn,
      offerStatus: offerAmountNgn ? 'pending' : undefined,
      timestamp: now,
    };

    setListings((prev) =>
      prev.map((c) => (c.id === listingId ? { ...c, inquiries: c.inquiries + 1 } : c))
    );

    const threadId = existing ? existing.id : `thread-${Date.now()}`;

    if (existing) {
      setThreads((prev) =>
        prev.map((t) =>
          t.id === existing.id
            ? { ...t, messages: [...t.messages, newMsg], updatedAt: now }
            : t
        )
      );
      setActiveThreadId(existing.id);
    } else {
      const newThread: ChatThread = {
        id: threadId,
        listingId,
        dealerId,
        dealerUid: dealer?.ownerUid,
        dealerName: dealer?.name,
        buyerUid,
        buyerName,
        dealerUnavailable: false,
        supportStatus: 'none',
        messages: [newMsg],
        updatedAt: now,
        unreadCount: 0,
      };
      setThreads((prev) => [newThread, ...prev]);
      setActiveThreadId(threadId);
    }

    if (offerAmountNgn) {
      const offerId = `offer-${msgId}`;
      const newOffer: OfferRecord = {
        id: offerId,
        threadId,
        messageId: msgId,
        listingId,
        vehicleTitle: car ? `${car.year} ${car.make} ${car.model}` : 'Vehicle Listing',
        buyerUid,
        buyerName,
        dealerId,
        dealerUid: dealer?.ownerUid,
        dealerName: dealer?.name ?? 'Verified Dealer',
        offerAmountNgn,
        askingPriceNgn: car?.priceNgn ?? offerAmountNgn,
        status: 'PENDING',
        settlementState: 'negotiation_only',
        createdAt: now,
        updatedAt: now,
      };
      setOffers((prev) => [newOffer, ...prev]);

      if (firebaseUser) {
        void setDoc(doc(db, 'offers', offerId), {
          id: offerId,
          threadId,
          messageId: msgId,
          listingId,
          vehicleTitle: newOffer.vehicleTitle.slice(0, 160),
          buyerUid: firebaseUser.uid,
          buyerName: buyerName.slice(0, 120),
          dealerId,
          ...(dealer?.ownerUid ? { dealerUid: dealer.ownerUid } : {}),
          dealerName: (dealer?.name ?? 'Verified Dealer').slice(0, 120),
          offerAmountNgn,
          askingPriceNgn: newOffer.askingPriceNgn,
          status: 'PENDING',
          settlementState: 'negotiation_only',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch((err) => handleFirestoreError(err, OperationType.CREATE, `offers/${offerId}`));
      }
    }

    if (firebaseUser) {
      void (async () => {
        try {
          if (!existing) {
            await setDoc(doc(db, 'chats', threadId), {
              id: threadId,
              listingId,
              dealerId,
              ...(dealer?.ownerUid ? { dealerUid: dealer.ownerUid } : {}),
              ...(dealer?.name ? { dealerName: dealer.name.slice(0, 120) } : {}),
              buyerUid: firebaseUser.uid,
              buyerName: buyerName.slice(0, 120),
              dealerUnavailable: false,
              supportStatus: 'none',
              lastMessagePreview: text.slice(0, 300),
              unreadCount: 0,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else {
            await updateDoc(doc(db, 'chats', threadId), {
              lastMessagePreview: text.slice(0, 300),
              updatedAt: serverTimestamp(),
            });
          }
          await setDoc(doc(db, 'chats', threadId, 'messages', msgId), {
            id: msgId,
            senderRole: 'buyer',
            senderUid: firebaseUser.uid,
            senderName: buyerName.slice(0, 120),
            isKarvoSupport: false,
            text: text.slice(0, 2000),
            ...(attachedListingId ? { attachedListingId } : {}),
            ...(offerAmountNgn ? { offerAmountNgn, offerStatus: 'pending' } : {}),
            timestamp: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `chats/${threadId}`);
        }
      })();
    }

    showToast(
      offerAmountNgn
        ? 'Offer sent directly to dealer'
        : existing
        ? 'Message sent in-app'
        : 'Conversation started with dealer'
    );
    return threadId;
  };

  const replyInThread = (
    threadId: string,
    text: string,
    senderRole: 'buyer' | 'dealer' = 'dealer',
    attachedListingId?: string
  ) => {
    const trimmed = text.trim();
    if (!trimmed && !attachedListingId) return;
    const now = new Date().toISOString();
    const msgId = `msg-${Date.now()}`;
    const targetThread = threads.find((t) => t.id === threadId);
    const dealer = targetThread ? dealers.find((d) => d.id === targetThread.dealerId) : undefined;
    const resolvedName =
      senderRole === 'dealer' ? dealer?.name ?? 'Verified Dealer' : targetThread?.buyerName ?? 'Buyer';

    setThreads((prev) =>
      prev.map((t) => {
        if (t.id !== threadId) return t;
        return {
          ...t,
          updatedAt: now,
          unreadCount: 0,
          messages: [
            ...t.messages,
            {
              id: msgId,
              senderRole,
              senderUid: firebaseUser?.uid,
              senderName: resolvedName,
              isKarvoSupport: false,
              text: trimmed,
              attachedListingId,
              timestamp: now,
            },
          ],
        };
      })
    );

    if (firebaseUser && targetThread) {
      void (async () => {
        try {
          await setDoc(doc(db, 'chats', threadId, 'messages', msgId), {
            id: msgId,
            senderRole,
            senderUid: firebaseUser.uid,
            senderName: resolvedName.slice(0, 120),
            isKarvoSupport: false,
            text: trimmed.slice(0, 2000),
            ...(attachedListingId ? { attachedListingId } : {}),
            timestamp: serverTimestamp(),
          });
          await updateDoc(doc(db, 'chats', threadId), {
            lastMessagePreview: (trimmed || 'Shared a car listing').slice(0, 300),
            unreadCount: 0,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `chats/${threadId}/messages/${msgId}`);
        }
      })();
    }
  };

  const respondToOffer = (
    threadId: string,
    messageId: string,
    status: 'accepted' | 'declined'
  ) => {
    const now = new Date().toISOString();
    const targetThread = threads.find((t) => t.id === threadId);
    const dealer = targetThread ? dealers.find((d) => d.id === targetThread.dealerId) : undefined;
    const targetMessage = targetThread?.messages.find((m) => m.id === messageId);
    const car = targetThread ? listings.find((l) => l.id === targetThread.listingId) : undefined;
    const offerId = `offer-${messageId}`;

    // NOTE: Accepting an offer NEVER automatically marks the vehicle as Sold or Paid!
    setThreads((prev) =>
      prev.map((t) => {
        if (t.id !== threadId) return t;
        const updatedMessages = t.messages.map((m) =>
          m.id === messageId ? { ...m, offerStatus: status } : m
        );
        const statusMsg: ChatMessage = {
          id: `msg-${Date.now()}`,
          senderRole: 'dealer',
          senderName: dealer?.name ?? 'Verified Dealer',
          isKarvoSupport: false,
          text:
            status === 'accepted'
              ? 'Offer accepted for inspection & direct settlement. Note: payment and title transfer remain outside automated checkout.'
              : 'Thank you for the offer — we are unable to accept that price right now, feel free to counter.',
          timestamp: now,
        };
        return {
          ...t,
          updatedAt: now,
          messages: [...updatedMessages, statusMsg],
        };
      })
    );

    const nextOfferStatus: OfferRecord['status'] = status === 'accepted' ? 'ACCEPTED' : 'REJECTED';
    setOffers((prev) => {
      const exists = prev.some((o) => o.id === offerId || o.messageId === messageId);
      if (exists) {
        return prev.map((o) =>
          o.id === offerId || o.messageId === messageId
            ? {
                ...o,
                status: nextOfferStatus,
                settlementState: 'negotiation_only',
                updatedAt: now,
                acceptedAt: status === 'accepted' ? now : o.acceptedAt,
              }
            : o
        );
      }
      if (!targetThread || !targetMessage?.offerAmountNgn) return prev;
      return [
        {
          id: offerId,
          threadId,
          messageId,
          listingId: targetThread.listingId,
          vehicleTitle: car ? `${car.year} ${car.make} ${car.model}` : 'Vehicle Listing',
          buyerUid: targetThread.buyerUid ?? 'buyer',
          buyerName: targetThread.buyerName,
          dealerId: targetThread.dealerId,
          dealerUid: targetThread.dealerUid,
          dealerName: dealer?.name ?? 'Verified Dealer',
          offerAmountNgn: targetMessage.offerAmountNgn,
          askingPriceNgn: car?.priceNgn ?? targetMessage.offerAmountNgn,
          status: nextOfferStatus,
          settlementState: 'negotiation_only',
          createdAt: targetMessage.timestamp,
          updatedAt: now,
          acceptedAt: status === 'accepted' ? now : undefined,
        },
        ...prev,
      ];
    });

    if (status === 'accepted' && targetThread && targetMessage?.offerAmountNgn) {
      const amountFormatted = `₦${targetMessage.offerAmountNgn.toLocaleString()}`;
      const vehicleLabel = car ? `${car.year} ${car.make} ${car.model}` : targetThread.listingId;
      void pushAdminNotification({
        type: 'OFFER_ACCEPTED',
        title: `Offer Accepted: ${vehicleLabel}`,
        message: `${dealer?.name ?? 'Dealer'} accepted ${amountFormatted} from ${
          targetThread.buyerName
        } on ${vehicleLabel}. Status: Negotiation accepted (manual settlement).`,
        relatedId: offerId,
      });
    }

    if (firebaseUser) {
      void updateDoc(doc(db, 'offers', offerId), {
        status: nextOfferStatus,
        settlementState: 'negotiation_only',
        updatedAt: serverTimestamp(),
        ...(status === 'accepted' ? { acceptedAt: serverTimestamp() } : {}),
      }).catch(() => {});
    }

    showToast(
      status === 'accepted'
        ? 'Offer accepted — Super Admin notified (sale not auto-completed)'
        : 'Offer declined'
    );
  };

  const markThreadRead = (threadId: string) => {
    setThreads((prev) =>
      prev.map((t) => (t.id === threadId ? { ...t, unreadCount: 0 } : t))
    );
  };

  const createListing: MarketplaceContextValue['createListing'] = (input) => {
    if (!accountUser || accountUser.role !== 'dealer') {
      showToast('Only verified dealers can post vehicles for sale');
      return null;
    }
    const dealer = dealers.find((d) => d.id === (accountUser.dealerId ?? input.dealerId));
    if (dealer && dealer.status === 'SUSPENDED') {
      showToast('This dealership account is suspended and cannot publish listings');
      return null;
    }
    if (dealer && !dealer.verified && !isSuperAdmin) {
      showToast('Your dealership KYC must be verified by Super Admin before listing cars');
      return null;
    }

    const requiresReview = platformSettings.requireListingApproval && !isSuperAdmin;
    const moderationStatus: VehicleModerationStatus = requiresReview ? 'PENDING_REVIEW' : 'APPROVED';
    const listingStatus: ListingStatus = requiresReview ? 'pending_review' : 'active';
    const id = `car-${Date.now()}`;

    const newCar: CarListing = {
      ...input,
      id,
      ownerUid: firebaseUser?.uid ?? accountUser.uid,
      status: listingStatus,
      moderationStatus,
      createdAt: new Date().toISOString(),
      views: 1,
      inquiries: 0,
      isOwnListing: true,
    };
    setListings((prev) => [newCar, ...prev]);

    if (requiresReview) {
      void pushAdminNotification({
        type: 'LISTING_PENDING_REVIEW',
        title: `Listing Awaiting Review: ${newCar.year} ${newCar.make} ${newCar.model}`,
        message: `${dealer?.name ?? accountUser.name} submitted a new vehicle for moderation approval.`,
        relatedId: id,
      });
    }

    if (firebaseUser) {
      void setDoc(doc(db, 'vehicles', id), {
        id,
        ownerUid: firebaseUser.uid,
        dealerId: newCar.dealerId,
        make: newCar.make.slice(0, 80),
        model: newCar.model.slice(0, 80),
        trim: newCar.trim.slice(0, 80),
        year: newCar.year,
        priceNgn: newCar.priceNgn,
        negotiable: newCar.negotiable,
        mileageKm: newCar.mileageKm,
        transmission: newCar.transmission,
        fuelType: newCar.fuelType,
        drivetrain: newCar.drivetrain,
        engine: newCar.engine,
        exteriorColor: newCar.exteriorColor,
        exteriorHex: newCar.exteriorHex,
        interiorColor: newCar.interiorColor,
        bodyType: newCar.bodyType,
        vin: newCar.vin,
        location: newCar.location,
        city: newCar.city,
        description: newCar.description.slice(0, 2500),
        features: newCar.features.slice(0, 30),
        media: newCar.media.slice(0, 20),
        featured: newCar.featured,
        status: listingStatus,
        moderationStatus,
        views: 1,
        inquiries: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch((err) => handleFirestoreError(err, OperationType.CREATE, `vehicles/${id}`));
    }

    showToast(
      requiresReview
        ? 'Listing submitted for Super Admin moderation review'
        : 'Listing published to Karvo Automobile'
    );
    return newCar;
  };

  const updateListingStatus = (listingId: string, status: ListingStatus) => {
    setListings((prev) =>
      prev.map((item) => (item.id === listingId ? { ...item, status } : item))
    );
    if (firebaseUser) {
      void updateDoc(doc(db, 'vehicles', listingId), {
        status,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
    showToast(`Listing marked as ${status === 'sold' ? 'Sold' : 'Active'}`);
  };

  const updateListingPrice = (listingId: string, priceNgn: number) => {
    setListings((prev) =>
      prev.map((item) => (item.id === listingId ? { ...item, priceNgn } : item))
    );
    if (firebaseUser) {
      void updateDoc(doc(db, 'vehicles', listingId), {
        priceNgn,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
    showToast('Listing price updated');
  };

  const toggleListingFeatured = (listingId: string) => {
    setListings((prev) =>
      prev.map((item) => (item.id === listingId ? { ...item, featured: !item.featured } : item))
    );
  };

  const deleteListing = (listingId: string) => {
    setListings((prev) => prev.filter((item) => item.id !== listingId));
    setSavedIds((prev) => prev.filter((id) => id !== listingId));
    setCompareIds((prev) => prev.filter((id) => id !== listingId));
    if (isSuperAdmin) {
      void deleteDoc(doc(db, 'vehicles', listingId)).catch(() => {});
      void writeAuditLog({
        action: 'VEHICLE_DELETED',
        targetType: 'vehicle',
        targetId: listingId,
        summary: `Deleted vehicle listing ${listingId}`,
      });
    }
    showToast('Listing deleted');
  };

  const recordBuyerUpload: MarketplaceContextValue['recordBuyerUpload'] = async ({
    source,
    title,
    fileName,
    fileType,
    fileUrl,
    relatedId,
  }) => {
    const id = `upload-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const now = new Date().toISOString();
    const record: BuyerUploadRecord = {
      id,
      uploaderUid: firebaseUser?.uid ?? accountUser?.uid ?? 'buyer-guest',
      uploaderName: accountUser?.name ?? 'Karvo Buyer',
      uploaderEmail: accountUser?.email ?? firebaseUser?.email ?? undefined,
      source,
      relatedId,
      title: title.slice(0, 160),
      fileName: fileName.slice(0, 180),
      fileType: fileType.slice(0, 80),
      fileUrl: fileUrl.slice(0, 240000),
      moderationStatus: platformSettings.requireBuyerUploadModeration ? 'PENDING' : 'APPROVED',
      createdAt: now,
      updatedAt: now,
    };
    setBuyerUploads((prev) => [record, ...prev]);

    if (platformSettings.requireBuyerUploadModeration) {
      void pushAdminNotification({
        type: 'BUYER_UPLOAD_FLAGGED',
        title: `Buyer Upload Submitted: ${record.fileName}`,
        message: `${record.uploaderName} uploaded a ${source.replace('_', ' ')} file for policy review.`,
        relatedId: id,
      });
    }

    if (firebaseUser) {
      try {
        await setDoc(doc(db, 'buyer_uploads', id), {
          id,
          uploaderUid: firebaseUser.uid,
          uploaderName: record.uploaderName.slice(0, 120),
          ...(record.uploaderEmail ? { uploaderEmail: record.uploaderEmail.slice(0, 180) } : {}),
          source,
          ...(relatedId ? { relatedId: sanitizeFirestoreId(relatedId) } : {}),
          title: record.title,
          fileName: record.fileName,
          fileType: record.fileType,
          fileUrl: record.fileUrl,
          moderationStatus: 'PENDING',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `buyer_uploads/${id}`);
      }
    }
  };

  const createCommunityPost: MarketplaceContextValue['createCommunityPost'] = ({
    title,
    body,
    category,
    authorName,
    authorRole,
    imageUrl,
    dealerId,
    attachedListingId,
  }) => {
    const isVerifiedDealer = accountUser?.role === 'dealer' && authorRole === 'Verified Dealer';
    const resolvedPostRole: CommunityPost['authorRole'] = isSuperAdmin
      ? 'Super Admin'
      : isVerifiedDealer
      ? 'Verified Dealer'
      : 'Buyer';
    const postId = `post-${Date.now()}`;
    const newPost: CommunityPost = {
      id: postId,
      authorUid: firebaseUser?.uid ?? accountUser?.uid,
      title: title.trim(),
      body: body.trim(),
      category:
        !isVerifiedDealer && category === 'Showroom Spotlight' ? 'Car Culture' : category,
      authorName: authorName.trim() || 'Karvo Automobile Member',
      authorRole: resolvedPostRole,
      dealerId: isVerifiedDealer ? dealerId : undefined,
      imageUrl,
      attachedListingId: isVerifiedDealer ? attachedListingId : undefined,
      isOwnPost: true,
      likes: 1,
      likedByMe: true,
      savedByMe: false,
      comments: [],
      createdAt: new Date().toISOString(),
    };
    setPosts((prev) => [newPost, ...prev]);

    // If a buyer uploaded custom data-URL media, log into Buyer Upload Moderation queue
    if (!isVerifiedDealer && !isSuperAdmin && imageUrl && imageUrl.startsWith('data:')) {
      void recordBuyerUpload({
        source: 'community_post',
        relatedId: postId,
        title: newPost.title,
        fileName: `${postId}.jpg`,
        fileType: 'image/jpeg',
        fileUrl: imageUrl,
      });
    }

    if (firebaseUser) {
      void setDoc(doc(db, 'community_posts', postId), {
        id: postId,
        authorUid: firebaseUser.uid,
        authorName: newPost.authorName.slice(0, 120),
        authorRole: newPost.authorRole,
        ...(newPost.dealerId ? { dealerId: newPost.dealerId } : {}),
        category: newPost.category,
        title: newPost.title.slice(0, 200),
        body: newPost.body.slice(0, 2500),
        ...(imageUrl ? { imageUrl: imageUrl.slice(0, 240000) } : {}),
        ...(newPost.attachedListingId ? { attachedListingId: newPost.attachedListingId } : {}),
        likes: 1,
        comments: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch((err) => handleFirestoreError(err, OperationType.CREATE, `community_posts/${postId}`));
    }

    showToast('Published to Community Feed');
  };

  const togglePostLike = (postId: string) => {
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const liked = !p.likedByMe;
        return {
          ...p,
          likedByMe: liked,
          likes: liked ? p.likes + 1 : Math.max(0, p.likes - 1),
        };
      })
    );
  };

  const togglePostSave = (postId: string) => {
    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, savedByMe: !p.savedByMe } : p))
    );
  };

  const openCommunityPost = (postId: string, dealerScopeId: string | null = null) => {
    setCommunityModalDealerScope(dealerScopeId);
    setActiveCommunityPostId(postId);
    setWatchedPostIds((prev) => [postId, ...prev.filter((id) => id !== postId)].slice(0, 20));
  };

  const closeCommunityPost = () => {
    setActiveCommunityPostId(null);
    setCommunityModalDealerScope(null);
  };

  const addPostComment = (
    postId: string,
    text: string,
    authorName = 'You',
    parentCommentId?: string
  ) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const isDealerAccount = accountUser?.role === 'dealer';
    const resolvedName = accountUser?.name || authorName.trim() || 'Buyer';
    const resolvedCommentRole: 'Verified Dealer' | 'Buyer' | 'Super Admin' = isSuperAdmin
      ? 'Super Admin'
      : isDealerAccount
      ? 'Verified Dealer'
      : 'Buyer';
    const newComment = {
      id: `c-${Date.now()}`,
      authorUid: firebaseUser?.uid ?? accountUser?.uid,
      authorName: resolvedName,
      authorRole: resolvedCommentRole,
      text: trimmed,
      likes: 0,
      likedByMe: false,
      replies: [],
      createdAt: new Date().toISOString(),
    };

    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        if (!parentCommentId) {
          return {
            ...p,
            comments: [...p.comments, newComment],
          };
        }
        return {
          ...p,
          comments: p.comments.map((c) =>
            c.id === parentCommentId
              ? { ...c, replies: [...(c.replies ?? []), newComment] }
              : c
          ),
        };
      })
    );
  };

  const toggleCommentLike = (postId: string, commentId: string) => {
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        return {
          ...p,
          comments: p.comments.map((c) => {
            if (c.id === commentId) {
              const liked = !c.likedByMe;
              const currentLikes = c.likes ?? 0;
              return {
                ...c,
                likedByMe: liked,
                likes: liked ? currentLikes + 1 : Math.max(0, currentLikes - 1),
              };
            }
            if (c.replies && c.replies.length > 0) {
              return {
                ...c,
                replies: c.replies.map((r) => {
                  if (r.id !== commentId) return r;
                  const liked = !r.likedByMe;
                  const currentLikes = r.likes ?? 0;
                  return {
                    ...r,
                    likedByMe: liked,
                    likes: liked ? currentLikes + 1 : Math.max(0, currentLikes - 1),
                  };
                }),
              };
            }
            return c;
          }),
        };
      })
    );
  };

  const toggleCompare = (carId: string) => {
    if (compareIds.includes(carId)) {
      setCompareIds((prev) => prev.filter((id) => id !== carId));
      showToast('Removed from comparison');
      return;
    }
    if (compareIds.length >= 3) {
      showToast('You can compare up to 3 vehicles at once. Remove one first.');
      return;
    }
    const next = [...compareIds, carId];
    setCompareIds(next);
    showToast(
      next.length >= 2
        ? `Added to comparison (${next.length}/3) — ready to compare`
        : 'Added to comparison (1/3)'
    );
  };

  const removeFromCompare = (carId: string) => {
    setCompareIds((prev) => {
      const next = prev.filter((id) => id !== carId);
      if (next.length === 0) {
        setCompareOpen(false);
      }
      return next;
    });
  };

  const clearCompare = () => {
    setCompareIds([]);
    setCompareOpen(false);
    showToast('Comparison list cleared');
  };

  const reportListing = (listingId: string, reason: string, details: string) => {
    const id = `rep-${Date.now()}`;
    const newReport: ListingReport = {
      id,
      listingId,
      reporterUid: firebaseUser?.uid,
      reason,
      details,
      status: 'OPEN',
      createdAt: new Date().toISOString(),
    };
    setReports((prev) => [newReport, ...prev]);

    void pushAdminNotification({
      type: 'LISTING_REPORT',
      title: `Listing Reported: ${reason}`,
      message: `${details.slice(0, 220)} (Listing ID: ${listingId})`,
      relatedId: id,
    });

    if (firebaseUser) {
      void setDoc(doc(db, 'reports', id), {
        id,
        listingId,
        reporterUid: firebaseUser.uid,
        reason: reason.slice(0, 160),
        details: details.slice(0, 1000),
        status: 'OPEN',
        createdAt: serverTimestamp(),
      }).catch((err) => handleFirestoreError(err, OperationType.CREATE, `reports/${id}`));
    }
    showToast('Report submitted for Super Admin review');
  };

  // --- SUPER ADMIN & STAFF OPERATIONS ---

  const loadVerificationDocuments = async (appId: string): Promise<PrivateKycDocument[]> => {
    const localRecord = dealerVerifications.find((v) => v.id === appId);
    if (!isSuperAdmin && localRecord?.ownerUid !== firebaseUser?.uid) {
      throw new Error('Unauthorized: Private KYC documents are restricted to Super Admin only.');
    }

    if (firebaseUser) {
      try {
        const docsSnap = await getDocs(
          query(collection(db, 'dealer_verifications', appId, 'private_documents'), limit(20))
        );
        if (!docsSnap.empty) {
          const fetched: PrivateKycDocument[] = docsSnap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ownerUid: String(data.ownerUid ?? ''),
              docCategory: data.docCategory,
              fileName: String(data.fileName ?? ''),
              mimeType: String(data.mimeType ?? ''),
              storageRef: data.storageRef,
              previewData: data.previewData,
              uploadedAt: toIsoString(data.uploadedAt),
            };
          });
          setDealerVerifications((prev) =>
            prev.map((v) => (v.id === appId ? { ...v, documents: fetched } : v))
          );
          await writeAuditLog({
            action: 'DEALER_KYC_DOCS_ACCESSED',
            targetType: 'dealer_verification',
            targetId: appId,
            summary: `Super Admin opened private KYC documents for verification ${appId}`,
          });
          return fetched;
        }
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.LIST,
          `dealer_verifications/${appId}/private_documents`
        );
      }
    }
    return localRecord?.documents ?? [];
  };

  const reviewDealerVerification = async (
    appId: string,
    nextStatus: DealerVerificationStatus,
    note: string,
    requestedAdditionalDocs?: string
  ) => {
    if (!isSuperAdmin) {
      showToast('Permission denied: Only Super Admin can approve or review Dealer KYC');
      return;
    }
    const target = dealerVerifications.find((v) => v.id === appId);
    const now = new Date().toISOString();
    const actorEmail = firebaseUser?.email ?? accountUser?.email ?? SUPER_ADMIN_EMAIL;
    const historyEntry = {
      status: nextStatus,
      note: note.trim() || `Status updated to ${nextStatus}`,
      actorEmail,
      timestamp: now,
    };

    setDealerVerifications((prev) =>
      prev.map((v) =>
        v.id === appId
          ? {
              ...v,
              status: nextStatus,
              reviewerNotes: note.trim(),
              requestedAdditionalDocs: requestedAdditionalDocs?.trim() || v.requestedAdditionalDocs,
              history: [...(v.history ?? []), historyEntry],
              updatedAt: now,
            }
          : v
      )
    );

    if (target) {
      const isNowVerified = nextStatus === 'VERIFIED';
      const isSuspended = nextStatus === 'SUSPENDED';
      setDealers((prev) =>
        prev.map((d) =>
          d.id === target.dealerId
            ? {
                ...d,
                verified: isNowVerified,
                status: nextStatus,
                idVerified: isNowVerified,
                businessProofVerified: isNowVerified,
              }
            : d
        )
      );
      setUserAccounts((prev) =>
        prev.map((u) =>
          u.uid === target.ownerUid
            ? {
                ...u,
                verified: isNowVerified,
                status: isSuspended ? 'suspended' : 'active',
                updatedAt: now,
              }
            : u
        )
      );

      if (firebaseUser) {
        try {
          await updateDoc(doc(db, 'dealer_verifications', appId), {
            status: nextStatus,
            reviewerNotes: note.trim().slice(0, 1000),
            ...(requestedAdditionalDocs
              ? { requestedAdditionalDocs: requestedAdditionalDocs.trim().slice(0, 500) }
              : {}),
            history: [...(target.history ?? []), historyEntry].slice(0, 30),
            updatedAt: serverTimestamp(),
          });
          await updateDoc(doc(db, 'dealers', target.dealerId), {
            verified: isNowVerified,
            status: nextStatus,
            idVerified: isNowVerified,
            businessProofVerified: isNowVerified,
            updatedAt: serverTimestamp(),
          }).catch(() => {});
          await updateDoc(doc(db, 'users', target.ownerUid), {
            verified: isNowVerified,
            status: isSuspended ? 'suspended' : 'active',
            updatedAt: serverTimestamp(),
          }).catch(() => {});
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `dealer_verifications/${appId}`);
        }
      }
    }

    await writeAuditLog({
      action: `DEALER_KYC_${nextStatus}`,
      targetType: 'dealer_verification',
      targetId: appId,
      summary: `${target?.dealershipName ?? appId} set to ${nextStatus}${note ? `: ${note}` : ''}`,
    });
    showToast(`Dealer KYC marked as ${nextStatus.replace('_', ' ')}`);
  };

  const moderateVehicleListing = async (
    vehicleId: string,
    status: VehicleModerationStatus,
    reason?: string
  ) => {
    if (!hasPermission('moderate_vehicles')) {
      showToast('Permission denied: Moderate vehicles access required');
      return;
    }
    const listingStatus: ListingStatus =
      status === 'APPROVED' ? 'active' : 'pending_review';

    setListings((prev) =>
      prev.map((car) =>
        car.id === vehicleId
          ? {
              ...car,
              moderationStatus: status,
              moderationReason: reason?.trim() || undefined,
              moderatedByUid: firebaseUser?.uid ?? accountUser?.uid,
              status: car.status === 'sold' ? 'sold' : listingStatus,
            }
          : car
      )
    );

    if (firebaseUser) {
      try {
        await updateDoc(doc(db, 'vehicles', vehicleId), {
          moderationStatus: status,
          ...(reason ? { moderationReason: reason.trim().slice(0, 600) } : {}),
          moderatedByUid: firebaseUser.uid,
          status: listingStatus,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Seed listing may exist locally before Firestore write
      }
    }

    await writeAuditLog({
      action: `VEHICLE_${status}`,
      targetType: 'vehicle',
      targetId: vehicleId,
      summary: `Vehicle ${vehicleId} moderated as ${status}${reason ? ` — ${reason}` : ''}`,
    });
    showToast(`Vehicle status updated to ${status.replace('_', ' ')}`);
  };

  const moderateBuyerUpload = async (
    uploadId: string,
    status: BuyerUploadStatus,
    reason: string
  ) => {
    if (!hasPermission('moderate_uploads')) {
      showToast('Permission denied: Upload moderation permission required');
      return;
    }
    const now = new Date().toISOString();
    setBuyerUploads((prev) =>
      prev.map((u) =>
        u.id === uploadId
          ? {
              ...u,
              moderationStatus: status,
              moderationReason: reason.trim(),
              moderatedByUid: firebaseUser?.uid ?? accountUser?.uid,
              updatedAt: now,
            }
          : u
      )
    );

    if (firebaseUser) {
      try {
        await updateDoc(doc(db, 'buyer_uploads', uploadId), {
          moderationStatus: status,
          moderationReason: reason.trim().slice(0, 600),
          moderatedByUid: firebaseUser.uid,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `buyer_uploads/${uploadId}`);
      }
    }

    await writeAuditLog({
      action: `BUYER_UPLOAD_${status}`,
      targetType: 'buyer_upload',
      targetId: uploadId,
      summary: `Buyer upload ${uploadId} marked ${status}: ${reason}`,
    });
    showToast(`Upload marked as ${status}`);
  };

  const inspectChatSilently = async (threadId: string): Promise<ChatMessage[]> => {
    if (!isStaff) {
      throw new Error('Unauthorized chat monitoring attempt.');
    }
    const target = threads.find((t) => t.id === threadId);
    let loadedMessages = target?.messages ?? [];

    if (firebaseUser && firebaseUser.emailVerified) {
      try {
        const msgSnap = await getDocs(
          query(collection(db, 'chats', threadId, 'messages'), orderBy('timestamp', 'asc'), limit(100))
        );
        if (!msgSnap.empty) {
          loadedMessages = msgSnap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              senderRole: data.senderRole,
              senderUid: data.senderUid,
              senderName: String(data.senderName ?? 'User'),
              isKarvoSupport: Boolean(data.isKarvoSupport),
              text: String(data.text ?? ''),
              attachedListingId: data.attachedListingId,
              offerAmountNgn: data.offerAmountNgn,
              offerStatus: data.offerStatus,
              timestamp: toIsoString(data.timestamp),
            };
          });
          setThreads((prev) =>
            prev.map((t) => (t.id === threadId ? { ...t, messages: loadedMessages } : t))
          );
        }
      } catch {
        // Seed thread may exist locally
      }
    }

    await writeAuditLog({
      action: 'CHAT_CONVERSATION_ACCESSED',
      targetType: 'chat_thread',
      targetId: threadId,
      summary: `Silently opened conversation ${threadId} (${target?.buyerName ?? 'Buyer'} ↔ ${
        dealers.find((d) => d.id === target?.dealerId)?.name ?? 'Dealer'
      }) without appearing as participant`,
    });
    return loadedMessages;
  };

  const markDealerUnavailable = async (threadId: string, unavailable: boolean) => {
    const now = new Date().toISOString();
    const target = threads.find((t) => t.id === threadId);
    const dealer = target ? dealers.find((d) => d.id === target.dealerId) : undefined;
    const nextSupportStatus = unavailable ? 'open' : 'none';

    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              dealerUnavailable: unavailable,
              supportStatus: nextSupportStatus,
              updatedAt: now,
            }
          : t
      )
    );

    if (unavailable) {
      await pushAdminNotification({
        type: 'SUPPORT_ESCALATION',
        title: `Dealer Unavailable: ${dealer?.name ?? 'Dealership'}`,
        message: `${target?.buyerName ?? 'Buyer'} requested KARVO Support assistance on thread ${threadId}.`,
        relatedId: threadId,
      });
    }

    if (firebaseUser) {
      try {
        await updateDoc(doc(db, 'chats', threadId), {
          dealerUnavailable: unavailable,
          supportStatus: nextSupportStatus,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Ignore if seed thread not yet mirrored in Firestore
      }
    }

    showToast(
      unavailable
        ? 'KARVO Support notified — an agent can now assist this buyer'
        : 'Dealer availability restored'
    );
  };

  const assignSupportAgent = async (threadId: string, agentUid: string, agentName: string) => {
    if (!isAdminOrAbove && !isSuperAdmin) {
      showToast('Permission denied: Only Admins or Super Admin can assign agents');
      return;
    }
    const now = new Date().toISOString();
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              supportStatus: 'assigned',
              assignedAgentUid: agentUid,
              assignedAgentName: agentName,
              updatedAt: now,
            }
          : t
      )
    );
    if (firebaseUser) {
      await updateDoc(doc(db, 'chats', threadId), {
        supportStatus: 'assigned',
        assignedAgentUid: agentUid,
        assignedAgentName: agentName.slice(0, 120),
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
    await writeAuditLog({
      action: 'SUPPORT_AGENT_ASSIGNED',
      targetType: 'chat_thread',
      targetId: threadId,
      summary: `Assigned conversation ${threadId} to agent ${agentName}`,
    });
    showToast(`Assigned to ${agentName}`);
  };

  const takeOverSupportChat = async (threadId: string) => {
    if (!isSuperAdmin && !isAdminOrAbove) {
      showToast('Permission denied');
      return;
    }
    const now = new Date().toISOString();
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              supportStatus: 'escalated',
              takenOverBySuperAdmin: true,
              assignedAgentUid: firebaseUser?.uid,
              assignedAgentName: 'KARVO Super Admin Support',
              updatedAt: now,
            }
          : t
      )
    );
    if (firebaseUser) {
      await updateDoc(doc(db, 'chats', threadId), {
        supportStatus: 'escalated',
        takenOverBySuperAdmin: true,
        assignedAgentUid: firebaseUser.uid,
        assignedAgentName: 'KARVO Super Admin Support',
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
    await writeAuditLog({
      action: 'SUPPORT_CHAT_TAKEOVER',
      targetType: 'chat_thread',
      targetId: threadId,
      summary: `Super Admin took over support conversation ${threadId}`,
    });
    showToast('Conversation taken over by KARVO Supervision');
  };

  const resolveSupportChat = async (threadId: string) => {
    if (!isStaff) return;
    const now = new Date().toISOString();
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId ? { ...t, supportStatus: 'resolved', updatedAt: now } : t
      )
    );
    if (firebaseUser) {
      await updateDoc(doc(db, 'chats', threadId), {
        supportStatus: 'resolved',
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
    await writeAuditLog({
      action: 'SUPPORT_CHAT_RESOLVED',
      targetType: 'chat_thread',
      targetId: threadId,
      summary: `Marked support thread ${threadId} as resolved`,
    });
    showToast('Support request marked resolved');
  };

  const sendKarvoSupportReply = async (threadId: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed || !isStaff || !firebaseUser) {
      showToast('Only authorized KARVO Support staff can send official support replies');
      return;
    }
    const now = new Date().toISOString();
    const msgId = `sup-${Date.now()}`;
    const senderRole: ChatMessage['senderRole'] = isSuperAdmin
      ? 'super_admin_support'
      : 'support_agent';
    const senderName = isSuperAdmin
      ? 'KARVO Support (Supervisor)'
      : `KARVO Support · ${accountUser?.name ?? 'Agent'}`;

    const supportMsg: ChatMessage = {
      id: msgId,
      senderRole,
      senderUid: firebaseUser.uid,
      senderName,
      isKarvoSupport: true,
      text: trimmed,
      timestamp: now,
    };

    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              supportStatus: t.supportStatus === 'none' ? 'assigned' : t.supportStatus,
              messages: [...t.messages, supportMsg],
              updatedAt: now,
            }
          : t
      )
    );

    try {
      await setDoc(doc(db, 'chats', threadId, 'messages', msgId), {
        id: msgId,
        senderRole,
        senderUid: firebaseUser.uid,
        senderName: senderName.slice(0, 120),
        isKarvoSupport: true,
        text: trimmed.slice(0, 2000),
        timestamp: serverTimestamp(),
      });
      await updateDoc(doc(db, 'chats', threadId), {
        lastMessagePreview: trimmed.slice(0, 300),
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Seed thread fallback
    }

    await writeAuditLog({
      action: 'KARVO_SUPPORT_REPLY_SENT',
      targetType: 'chat_thread',
      targetId: threadId,
      summary: `${senderName} replied to buyer in thread ${threadId}`,
    });
    showToast('KARVO Support reply sent to buyer');
  };

  const toggleUserSuspension = async (uid: string, nextStatus: 'active' | 'suspended') => {
    if (!hasPermission('manage_users')) {
      showToast('Permission denied: User management access required');
      return;
    }
    const target = userAccounts.find((u) => u.uid === uid);
    if (target?.role === 'SUPER_ADMIN') {
      showToast('The Super Admin account cannot be suspended');
      return;
    }
    if (!isSuperAdmin && (target?.role === 'ADMIN' || target?.role === 'AGENT')) {
      showToast('Only Super Admin can suspend or reactivate staff accounts');
      return;
    }

    const now = new Date().toISOString();
    setUserAccounts((prev) =>
      prev.map((u) => (u.uid === uid ? { ...u, status: nextStatus, updatedAt: now } : u))
    );

    if (firebaseUser) {
      try {
        await updateDoc(doc(db, 'users', uid), {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    }

    await writeAuditLog({
      action: nextStatus === 'suspended' ? 'USER_SUSPENDED' : 'USER_REACTIVATED',
      targetType: 'user',
      targetId: uid,
      summary: `${target?.email ?? uid} set to ${nextStatus}`,
    });
    showToast(`Account ${nextStatus === 'suspended' ? 'suspended' : 'reactivated'}`);
  };

  const deleteUserByAdmin = async (uid: string) => {
    if (!hasPermission('manage_users')) {
      showToast('Permission denied: User management access required');
      return;
    }
    if (uid === firebaseUser?.uid || uid === accountUser?.uid) {
      showToast('You cannot delete your own active account from the admin directory');
      return;
    }

    const target = userAccounts.find((u) => u.uid === uid);
    if (!target) {
      showToast('User account not found');
      return;
    }
    if (target.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()) {
      showToast('The primary Company Owner account cannot be deleted');
      return;
    }
    if (!isSuperAdmin && (target.role === 'ADMIN' || target.role === 'AGENT' || target.role === 'SUPER_ADMIN')) {
      showToast('Only Super Admin can delete staff or Super Admin accounts');
      return;
    }

    if (firebaseUser) {
      try {
        await deleteDoc(doc(db, 'users', uid));
        if (target.dealerId) {
          await deleteDoc(doc(db, 'dealers', target.dealerId)).catch(() => {});
        }
        if (isSuperAdmin) {
          await deleteDoc(doc(db, 'admin_roles', uid)).catch(() => {});
          await deleteDoc(doc(db, 'super_admin_badges', uid)).catch(() => {});
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
        showToast('Unable to delete user from directory. Please try again.');
        return;
      }
    }

    setUserAccounts((prev) => prev.filter((u) => u.uid !== uid));
    if (target.dealerId) {
      const targetDealerId = target.dealerId;
      setDealers((prev) => prev.filter((d) => d.id !== targetDealerId));
    }
    if (target.role === 'SUPER_ADMIN' || target.role === 'ADMIN' || target.role === 'AGENT') {
      setAdminRoleAssignments((prev) => prev.filter((r) => r.uid !== uid));
      setSuperAdminBadges((prev) => prev.filter((b) => b.uid !== uid));
    }

    await writeAuditLog({
      action: 'USER_DELETED',
      targetType: 'user',
      targetId: uid,
      summary: `Deleted ${target.role} account ${target.email || target.name || uid} from KARVO directory`,
    });
    showToast(`Deleted ${target.name} from user directory`);
  };

  const promoteUserToSuperAdmin = async (target: {
    uid: string;
    email: string;
    name: string;
  }) => {
    if (!isSuperAdmin || !firebaseUser) {
      showToast('Permission denied: Only a verified Super Admin can promote another Super Admin');
      return;
    }
    const cleanUid = sanitizeFirestoreId(target.uid.trim());
    const cleanName = (target.name.trim() || target.email.split('@')[0] || 'KARVO Super Admin').slice(
      0,
      120
    );
    const cleanEmail = target.email.trim().slice(0, 180);
    const allPerms: AdminPermission[] = [
      'manage_users',
      'moderate_vehicles',
      'moderate_uploads',
      'manage_support',
      'view_offers',
      'manage_reports',
    ];
    const now = new Date().toISOString();

    const roleRecord: AdminRoleAssignment = {
      uid: cleanUid,
      email: cleanEmail,
      name: cleanName,
      role: 'SUPER_ADMIN',
      permissions: allPerms,
      status: 'active',
      assignedByUid: firebaseUser.uid,
      createdAt: now,
      updatedAt: now,
    };

    setAdminRoleAssignments((prev) => {
      const idx = prev.findIndex((r) => r.uid === cleanUid);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...roleRecord, createdAt: prev[idx].createdAt };
        return next;
      }
      return [roleRecord, ...prev];
    });

    setUserAccounts((prev) =>
      prev.map((u) =>
        u.uid === cleanUid
          ? { ...u, role: 'SUPER_ADMIN', status: 'active', verified: true, updatedAt: now }
          : u
      )
    );

    setSuperAdminBadges((prev) => {
      const nextBadge: PublicSuperAdminBadge = {
        uid: cleanUid,
        displayName: cleanName,
        badge: 'GOLDEN_SUPER_ADMIN',
        active: true,
        grantedAt: now,
      };
      const idx = prev.findIndex((b) => b.uid === cleanUid);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = nextBadge;
        return next;
      }
      return [nextBadge, ...prev];
    });

    try {
      await setDoc(doc(db, 'admin_roles', cleanUid), {
        uid: cleanUid,
        email: cleanEmail,
        name: cleanName,
        role: 'SUPER_ADMIN',
        permissions: allPerms,
        status: 'active',
        assignedByUid: firebaseUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'super_admin_badges', cleanUid), {
        uid: cleanUid,
        displayName: cleanName,
        badge: 'GOLDEN_SUPER_ADMIN',
        active: true,
        grantedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'users', cleanUid), {
        role: 'SUPER_ADMIN',
        status: 'active',
        verified: true,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `admin_roles/${cleanUid}`);
    }

    await writeAuditLog({
      action: 'SUPER_ADMIN_PROMOTED',
      targetType: 'user',
      targetId: cleanUid,
      summary: `Promoted ${cleanName} (${cleanEmail}) to Super Admin with Golden Verified Badge`,
    });
    showToast(`${cleanName} is now a Super Admin with a Golden Verified Badge`);
  };

  const promoteUserByEmailToSuperAdmin = async (emailInput: string): Promise<boolean> => {
    if (!isSuperAdmin || !firebaseUser) {
      showToast('Permission denied: Only a Super Admin can promote users');
      return false;
    }
    const cleanInput = emailInput.trim();
    if (!cleanInput || !cleanInput.includes('@')) {
      showToast('Enter a valid email address for a registered user');
      return false;
    }

    const inMemory = userAccounts.find(
      (u) => u.email.toLowerCase() === cleanInput.toLowerCase()
    );
    if (inMemory) {
      await promoteUserToSuperAdmin({
        uid: inMemory.uid,
        email: inMemory.email,
        name: inMemory.name,
      });
      return true;
    }

    try {
      const snap = await getDocs(
        query(collection(db, 'users'), where('email', '==', cleanInput), limit(1))
      );
      let docSnap = snap.docs[0];
      if (!docSnap && cleanInput !== cleanInput.toLowerCase()) {
        const lowerSnap = await getDocs(
          query(collection(db, 'users'), where('email', '==', cleanInput.toLowerCase()), limit(1))
        );
        docSnap = lowerSnap.docs[0];
      }
      if (!docSnap) {
        showToast(
          'No registered user found with that email yet. Have them sign in first.'
        );
        return false;
      }
      const data = docSnap.data();
      await promoteUserToSuperAdmin({
        uid: docSnap.id,
        email: String(data.email ?? cleanInput),
        name: String(data.name ?? cleanInput.split('@')[0]),
      });
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'users');
      return false;
    }
  };

  const revokeSuperAdminRole = async (uid: string) => {
    if (!isSuperAdmin || !firebaseUser) {
      showToast('Permission denied: Only Super Admin can remove Super Admin privileges');
      return;
    }
    const targetUser = userAccounts.find((u) => u.uid === uid);
    const targetAssign = adminRoleAssignments.find((a) => a.uid === uid);
    const targetEmail = (targetUser?.email ?? targetAssign?.email ?? '').toLowerCase();
    if (targetEmail === SUPER_ADMIN_EMAIL.toLowerCase()) {
      showToast('The primary Company Owner Super Admin cannot be demoted');
      return;
    }

    const now = new Date().toISOString();
    setAdminRoleAssignments((prev) => prev.filter((r) => r.uid !== uid));
    setSuperAdminBadges((prev) => prev.filter((b) => b.uid !== uid));
    setUserAccounts((prev) =>
      prev.map((u) =>
        u.uid === uid
          ? {
              ...u,
              role: u.dealerId ? 'DEALER' : 'BUYER',
              verified: Boolean(u.dealerId),
              updatedAt: now,
            }
          : u
      )
    );

    try {
      await deleteDoc(doc(db, 'admin_roles', uid));
      await deleteDoc(doc(db, 'super_admin_badges', uid)).catch(() => {});
      await updateDoc(doc(db, 'users', uid), {
        role: targetUser?.dealerId ? 'DEALER' : 'BUYER',
        verified: Boolean(targetUser?.dealerId),
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `admin_roles/${uid}`);
    }

    await writeAuditLog({
      action: 'SUPER_ADMIN_REVOKED',
      targetType: 'user',
      targetId: uid,
      summary: `Removed Super Admin role and golden badge for ${targetUser?.name ?? uid}`,
    });
    showToast('Super Admin role and golden verified badge removed');
  };

  const assignAdminOrAgentRole = async (params: {
    uid: string;
    email: string;
    name: string;
    role: 'SUPER_ADMIN' | 'ADMIN' | 'AGENT';
    permissions: AdminPermission[];
  }) => {
    if (!isSuperAdmin || !firebaseUser) {
      showToast('Permission denied: Only Super Admin can manage Admin & Agent roles');
      return;
    }
    if (params.role === 'SUPER_ADMIN') {
      await promoteUserToSuperAdmin({
        uid: params.uid,
        email: params.email,
        name: params.name,
      });
      return;
    }
    const cleanUid = sanitizeFirestoreId(params.uid.trim());
    if (params.email.trim().toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()) {
      showToast('Company Owner holds exclusive Super Admin authority');
      return;
    }

    const now = new Date().toISOString();
    const record: AdminRoleAssignment = {
      uid: cleanUid,
      email: params.email.trim(),
      name: params.name.trim(),
      role: params.role,
      permissions: params.permissions,
      status: 'active',
      assignedByUid: firebaseUser.uid,
      createdAt: now,
      updatedAt: now,
    };

    setAdminRoleAssignments((prev) => {
      const idx = prev.findIndex((r) => r.uid === cleanUid);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...record, createdAt: prev[idx].createdAt };
        return next;
      }
      return [record, ...prev];
    });

    try {
      await setDoc(doc(db, 'admin_roles', cleanUid), {
        uid: cleanUid,
        email: record.email.slice(0, 180),
        name: record.name.slice(0, 120),
        role: record.role,
        permissions: record.permissions.slice(0, 15),
        status: 'active',
        assignedByUid: firebaseUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'users', cleanUid), {
        role: record.role,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `admin_roles/${cleanUid}`);
    }

    await writeAuditLog({
      action: `STAFF_ROLE_ASSIGNED_${params.role}`,
      targetType: 'admin_role',
      targetId: cleanUid,
      summary: `Assigned ${params.role} role to ${record.name} (${record.email})`,
    });
    showToast(`${params.role} role assigned to ${record.name}`);
  };

  const revokeAdminOrAgentRole = async (uid: string) => {
    if (!isSuperAdmin || !firebaseUser) {
      showToast('Permission denied: Only Super Admin can revoke staff roles');
      return;
    }
    const existingAssign = adminRoleAssignments.find((r) => r.uid === uid);
    if (existingAssign?.role === 'SUPER_ADMIN') {
      await revokeSuperAdminRole(uid);
      return;
    }
    setAdminRoleAssignments((prev) =>
      prev.map((r) => (r.uid === uid ? { ...r, status: 'revoked', updatedAt: new Date().toISOString() } : r))
    );
    try {
      await deleteDoc(doc(db, 'admin_roles', uid));
      await updateDoc(doc(db, 'users', uid), {
        role: 'BUYER',
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `admin_roles/${uid}`);
    }
    await writeAuditLog({
      action: 'STAFF_ROLE_REVOKED',
      targetType: 'admin_role',
      targetId: uid,
      summary: `Revoked administrative/agent role for UID ${uid}`,
    });
    showToast('Staff access revoked');
  };

  const updatePlatformSettings = async (updates: Partial<PlatformSettings>) => {
    if (!isSuperAdmin || !firebaseUser) {
      showToast('Permission denied: Only Super Admin can modify platform settings');
      return;
    }
    const next: PlatformSettings = {
      ...platformSettings,
      ...updates,
      updatedAt: new Date().toISOString(),
      updatedByUid: firebaseUser.uid,
    };
    setPlatformSettings(next);

    try {
      await setDoc(doc(db, 'platform_settings', 'global'), {
        requireListingApproval: next.requireListingApproval,
        requireBuyerUploadModeration: next.requireBuyerUploadModeration,
        autoEscalateUnavailableDealerMinutes: Math.max(
          1,
          Math.min(1440, Math.round(next.autoEscalateUnavailableDealerMinutes))
        ),
        vehicleCategories: next.vehicleCategories.slice(0, 20),
        supportGreeting: (next.supportGreeting ?? '').slice(0, 400),
        updatedAt: serverTimestamp(),
        updatedByUid: firebaseUser.uid,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'platform_settings/global');
    }

    await writeAuditLog({
      action: 'PLATFORM_SETTINGS_UPDATED',
      targetType: 'platform_settings',
      targetId: 'global',
      summary: `Updated platform settings (listing approval: ${
        next.requireListingApproval ? 'Required' : 'Auto'
      })`,
    });
    showToast('Platform settings saved');
  };

  const markAdminNotificationRead = async (notifId: string) => {
    setAdminNotifications((prev) =>
      prev.map((n) => (n.id === notifId ? { ...n, read: true } : n))
    );
    if (isAdminOrAbove) {
      await updateDoc(doc(db, 'admin_notifications', notifId), { read: true }).catch(() => {});
    }
  };

  const markAllAdminNotificationsRead = async () => {
    const unread = adminNotifications.filter((n) => !n.read);
    setAdminNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    if (isAdminOrAbove) {
      await Promise.all(
        unread.map((n) =>
          updateDoc(doc(db, 'admin_notifications', n.id), { read: true }).catch(() => {})
        )
      );
    }
  };

  const updateReportStatus = async (
    reportId: string,
    status: 'OPEN' | 'REVIEWED' | 'RESOLVED' | 'DISMISSED'
  ) => {
    if (!isAdminOrAbove) return;
    setReports((prev) =>
      prev.map((r) => (r.id === reportId ? { ...r, status } : r))
    );
    await updateDoc(doc(db, 'reports', reportId), { status }).catch(() => {});
    await writeAuditLog({
      action: `REPORT_${status}`,
      targetType: 'report',
      targetId: reportId,
      summary: `Report ${reportId} updated to ${status}`,
    });
    showToast(`Report marked ${status.toLowerCase()}`);
  };

  const deleteCommunityPostByAdmin = async (postId: string, reason: string) => {
    if (!hasPermission('moderate_uploads')) {
      showToast('Permission denied');
      return;
    }
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    await deleteDoc(doc(db, 'community_posts', postId)).catch(() => {});
    await writeAuditLog({
      action: 'COMMUNITY_POST_REMOVED',
      targetType: 'community_post',
      targetId: postId,
      summary: `Removed community post ${postId}: ${reason}`,
    });
    showToast('Community post removed');
  };

  return (
    <MarketplaceContext.Provider
      value={{
        authReady,
        firebaseUser,
        view,
        setView,
        isSignedIn,
        accountUser,
        isSuperAdmin,
        isAdminOrAbove,
        isStaff,
        hasPermission,
        authScreenMode,
        setAuthScreenMode,
        resetOobCode,
        resetEmailTarget,
        clearPasswordResetState,
        confirmPasswordResetAction,
        resendVerificationEmail,
        refreshEmailVerification,
        changePassword,
        signInWithGoogle,
        signUpWithEmail,
        signInWithEmail,
        sendPasswordReset,
        completeDealerRegistration,
        signOutDemo,
        updateAccountProfile,
        deleteAccount,
        loginModalOpen,
        setLoginModalOpen,
        authModalPreset,
        openAuthModal,
        dashboardTab,
        setDashboardTab,
        selectedCarId,
        openCarDetail,
        selectedDealerId,
        openDealerProfile,
        selectedBuyerName,
        openBuyerProfile,
        listings,
        publicListings,
        dealers,
        getDealerById,
        filters,
        setFilters,
        resetFilters,
        filteredListings,
        savedIds,
        toggleSaved,
        compareIds,
        compareOpen,
        setCompareOpen,
        toggleCompare,
        removeFromCompare,
        clearCompare,
        savedSearches,
        saveCurrentSearch,
        applySavedSearch,
        deleteSavedSearch,
        threads,
        activeThreadId,
        setActiveThreadId,
        sendMessageOrOffer,
        replyInThread,
        respondToOffer,
        markThreadRead,
        createListing,
        updateListingStatus,
        updateListingPrice,
        toggleListingFeatured,
        deleteListing,
        posts,
        createCommunityPost,
        togglePostLike,
        togglePostSave,
        addPostComment,
        toggleCommentLike,
        watchedPostIds,
        activeCommunityPostId,
        communityModalDealerScope,
        openCommunityPost,
        closeCommunityPost,
        reportListing,
        reports,
        toastMessage,
        showToast,
        superAdminBadges,
        isVerifiedSuperAdminAuthor,
        userAccounts,
        adminRoleAssignments,
        dealerVerifications,
        buyerUploads,
        offers,
        adminNotifications,
        auditLogs,
        platformSettings,
        loadVerificationDocuments,
        reviewDealerVerification,
        moderateVehicleListing,
        moderateBuyerUpload,
        recordBuyerUpload,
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
        deleteCommunityPostByAdmin,
        refreshStaffData,
      }}
    >
      {children}
    </MarketplaceContext.Provider>
  );
}

export function useMarketplace() {
  const ctx = useContext(MarketplaceContext);
  if (!ctx) {
    throw new Error('useMarketplace must be used within MarketplaceProvider');
  }
  return ctx;
}
