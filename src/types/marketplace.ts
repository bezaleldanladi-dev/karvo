export type AppView =
  | 'landing'
  | 'marketplace'
  | 'detail'
  | 'create'
  | 'dashboard'
  | 'community'
  | 'dealer'
  | 'buyer'
  | 'settings'
  | 'super_admin'
  | 'auth';

export type DashboardTab = 'saved' | 'listings' | 'messages' | 'verification';

export type SystemRole = 'BUYER' | 'DEALER' | 'AGENT' | 'ADMIN' | 'SUPER_ADMIN';

export type AdminPermission =
  | 'manage_users'
  | 'moderate_vehicles'
  | 'moderate_uploads'
  | 'manage_support'
  | 'view_offers'
  | 'manage_reports';

export type VehicleModerationStatus =
  | 'PENDING_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'NEEDS_CORRECTION'
  | 'SUSPENDED';

export type DealerVerificationStatus =
  | 'PENDING'
  | 'UNDER_REVIEW'
  | 'VERIFIED'
  | 'REJECTED'
  | 'SUSPENDED';

export type BuyerUploadStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'FLAGGED'
  | 'REMOVED';

export type BuyerUploadSource =
  | 'community_post'
  | 'chat_attachment'
  | 'profile_photo'
  | 'dispute_evidence';

export type SupportStatus = 'none' | 'open' | 'assigned' | 'escalated' | 'resolved';

export type OfferStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED';

export type AdminNotificationType =
  | 'OFFER_ACCEPTED'
  | 'DEALER_KYC_SUBMITTED'
  | 'LISTING_PENDING_REVIEW'
  | 'BUYER_UPLOAD_FLAGGED'
  | 'SUPPORT_ESCALATION'
  | 'LISTING_REPORT';

export type TransmissionType = 'Automatic' | 'Manual';

export type FuelType = 'Petrol' | 'Hybrid' | 'Diesel' | 'Electric';

export type BodyType = 'SUV' | 'Sedan' | 'Pickup' | 'Crossover' | 'Coupe' | 'Hatchback';

export type ListingStatus = 'active' | 'sold' | 'pending_review';

export interface DealerProfile {
  id: string;
  ownerUid?: string;
  name: string;
  location: string;
  city: string;
  verified: boolean;
  status?: DealerVerificationStatus;
  cacNumber: string;
  rating: number;
  reviewCount: number;
  closedSales: number;
  avgResponseMinutes: number;
  rank: number;
  memberSince: string;
  planTier: 'Verified Dealer' | 'Pro Showroom';
  phoneVerified: boolean;
  idVerified: boolean;
  businessProofVerified: boolean;
  bio?: string;
}

export interface ConditionReport {
  overallGrade: 'A+' | 'A' | 'B+' | 'B';
  engineScore: number;
  exteriorScore: number;
  interiorScore: number;
  accidentFree: boolean;
  serviceHistory: boolean;
  customsCleared: boolean;
  firstBodyPaint: boolean;
  summaryNotes: string;
}

export interface VehicleMediaSlide {
  id: string;
  type: 'photo' | 'studio_svg';
  url?: string;
  label: string;
  bodyStyle?: BodyType;
  colorHex?: string;
  accentLabel?: string;
}

export interface CarListing {
  id: string;
  ownerUid?: string;
  make: string;
  model: string;
  trim: string;
  year: number;
  priceNgn: number;
  negotiable: boolean;
  mileageKm: number;
  transmission: TransmissionType;
  fuelType: FuelType;
  drivetrain: string;
  engine: string;
  exteriorColor: string;
  exteriorHex: string;
  interiorColor: string;
  bodyType: BodyType;
  vin: string;
  location: string;
  city: string;
  description: string;
  features: string[];
  media: VehicleMediaSlide[];
  condition: ConditionReport;
  dealerId: string;
  isOwnListing?: boolean;
  featured: boolean;
  status: ListingStatus;
  moderationStatus?: VehicleModerationStatus;
  moderationReason?: string;
  moderatedByUid?: string;
  createdAt: string;
  views: number;
  inquiries: number;
}

export interface MarketplaceFilters {
  query: string;
  make: string;
  model: string;
  bodyType: 'All' | BodyType;
  yearMin: string;
  yearMax: string;
  priceMin: string;
  priceMax: string;
  maxMileage: string;
  transmission: 'All' | TransmissionType;
  transmissions: TransmissionType[];
  fuelTypes: FuelType[];
  usageConditions: ('Foreign Used' | 'Nigerian Used' | 'Brand New')[];
  verifiedOnly: boolean;
  location: string;
  locations: string[];
  condition: 'All' | 'A+' | 'A' | 'accident_free' | 'customs_cleared';
  dealerId: string;
  sortBy:
    | 'featured'
    | 'newest'
    | 'price_asc'
    | 'price_desc'
    | 'popular'
    | 'updated'
    | 'mileage_asc'
    | 'year_desc';
}

export interface SavedSearch {
  id: string;
  label: string;
  filters: MarketplaceFilters;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  senderRole: 'buyer' | 'dealer' | 'support_agent' | 'super_admin_support';
  senderUid?: string;
  senderName: string;
  isKarvoSupport?: boolean;
  text: string;
  attachedListingId?: string;
  offerAmountNgn?: number;
  offerStatus?: 'pending' | 'accepted' | 'declined';
  timestamp: string;
}

export interface ChatThread {
  id: string;
  listingId: string;
  dealerId: string;
  dealerUid?: string;
  dealerName?: string;
  buyerUid?: string;
  buyerName: string;
  dealerUnavailable?: boolean;
  supportStatus?: SupportStatus;
  assignedAgentUid?: string;
  assignedAgentName?: string;
  takenOverBySuperAdmin?: boolean;
  messages: ChatMessage[];
  updatedAt: string;
  unreadCount: number;
}

export interface CommunityComment {
  id: string;
  authorUid?: string;
  authorName: string;
  authorRole: 'Verified Dealer' | 'Buyer' | 'Super Admin';
  location?: string;
  text: string;
  likes?: number;
  likedByMe?: boolean;
  replies?: CommunityComment[];
  createdAt: string;
}

export interface CommunityPost {
  id: string;
  authorUid?: string;
  authorName: string;
  authorRole: 'Verified Dealer' | 'Buyer' | 'Super Admin';
  dealerId?: string;
  category:
    | 'Market Update'
    | 'Ownership Review'
    | 'Buying Guide'
    | 'Showroom Spotlight'
    | 'Car Culture';
  title: string;
  body: string;
  imageUrl?: string;
  attachedListingId?: string;
  isOwnPost?: boolean;
  likes: number;
  likedByMe?: boolean;
  savedByMe?: boolean;
  comments: CommunityComment[];
  createdAt: string;
}

export interface ListingReport {
  id: string;
  listingId: string;
  reporterUid?: string;
  reason: string;
  details: string;
  status?: 'OPEN' | 'REVIEWED' | 'RESOLVED' | 'DISMISSED';
  createdAt: string;
}

export interface DealerKycProfile {
  directorName: string;
  phone: string;
  cacType: 'RC' | 'BN';
  cacNumber: string;
  nin: string;
  govIdType: 'NIN Slip / Card' | 'International Passport' | 'FRSC Driver Licence' | 'PVC';
  govIdNumber?: string;
  tin?: string;
  scumlNumber?: string;
  state: string;
  city: string;
  showroomAddress: string;
  cacDocName?: string;
  govIdDocName?: string;
  utilityDocName?: string;
  cacDocData?: string;
  govIdDocData?: string;
  utilityDocData?: string;
  kycStatus: 'verified' | 'pending_review';
  submittedAt: string;
}

export interface AccountProfile {
  uid?: string;
  name: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  avatarUrl?: string;
  preferredLocations?: string[];
  preferredBudget?: string;
  favouriteBrands?: string[];
  notifications?: {
    messages: boolean;
    priceDrops: boolean;
    savedSearches: boolean;
    communityReplies: boolean;
  };
  twoFactorEnabled?: boolean;
  role: 'buyer' | 'dealer';
  systemRole: SystemRole;
  accountStatus?: 'active' | 'suspended';
  adminPermissions?: AdminPermission[];
  isFirebaseAuth?: boolean;
  emailVerified?: boolean;
  authProvider?: string;
  verified: boolean;
  dealerId?: string;
  contact?: string;
  dealerKyc?: DealerKycProfile;
}

export interface UserAccountRecord {
  uid: string;
  name: string;
  email: string;
  role: SystemRole;
  status: 'active' | 'suspended';
  verified: boolean;
  emailVerified?: boolean;
  authProvider?: string;
  dealerId?: string;
  preferredLocations?: string[];
  preferredBudget?: string;
  favouriteBrands?: string[];
  avatarUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminRoleAssignment {
  uid: string;
  email: string;
  name: string;
  role: 'SUPER_ADMIN' | 'ADMIN' | 'AGENT';
  permissions: AdminPermission[];
  status: 'active' | 'revoked';
  assignedByUid: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicSuperAdminBadge {
  uid: string;
  displayName: string;
  badge: 'GOLDEN_SUPER_ADMIN';
  active: boolean;
  grantedAt: string;
}

export interface PrivateKycDocument {
  id: string;
  ownerUid: string;
  docCategory: 'CAC_CERTIFICATE' | 'DIRECTOR_GOV_ID' | 'SHOWROOM_UTILITY' | 'ADDITIONAL_KYC';
  fileName: string;
  mimeType: string;
  storageRef?: string;
  previewData?: string;
  uploadedAt: string;
}

export interface DealerVerificationHistoryEntry {
  status: DealerVerificationStatus;
  note: string;
  actorEmail: string;
  timestamp: string;
}

export interface DealerVerificationRecord {
  id: string;
  dealerId: string;
  ownerUid: string;
  dealershipName: string;
  directorName: string;
  email: string;
  phone: string;
  cacType: 'RC' | 'BN';
  cacNumber: string;
  nin: string;
  govIdType: string;
  govIdNumber?: string;
  tin?: string;
  scumlNumber?: string;
  state: string;
  city: string;
  showroomAddress: string;
  cacDocName?: string;
  govIdDocName?: string;
  utilityDocName?: string;
  status: DealerVerificationStatus;
  reviewerNotes?: string;
  requestedAdditionalDocs?: string;
  history?: DealerVerificationHistoryEntry[];
  documents?: PrivateKycDocument[];
  submittedAt: string;
  updatedAt: string;
}

export interface BuyerUploadRecord {
  id: string;
  uploaderUid: string;
  uploaderName: string;
  uploaderEmail?: string;
  source: BuyerUploadSource;
  relatedId?: string;
  title: string;
  fileName: string;
  fileType: string;
  fileUrl: string;
  moderationStatus: BuyerUploadStatus;
  moderationReason?: string;
  moderatedByUid?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OfferRecord {
  id: string;
  threadId: string;
  messageId?: string;
  listingId: string;
  vehicleTitle: string;
  buyerUid: string;
  buyerName: string;
  dealerId: string;
  dealerUid?: string;
  dealerName: string;
  offerAmountNgn: number;
  askingPriceNgn: number;
  status: OfferStatus;
  settlementState: 'negotiation_only';
  createdAt: string;
  updatedAt: string;
  acceptedAt?: string;
}

export interface AdminNotification {
  id: string;
  type: AdminNotificationType;
  title: string;
  message: string;
  relatedId?: string;
  read: boolean;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorUid: string;
  actorEmail: string;
  actorRole: 'SUPER_ADMIN' | 'ADMIN' | 'AGENT';
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt: string;
}

export interface PlatformSettings {
  requireListingApproval: boolean;
  requireBuyerUploadModeration: boolean;
  autoEscalateUnavailableDealerMinutes: number;
  vehicleCategories: string[];
  supportGreeting?: string;
  updatedAt: string;
  updatedByUid: string;
}
