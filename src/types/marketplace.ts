export type Language = 'ar' | 'fr';

export type ListingType = 'sale' | 'exchange' | 'both' | 'free';

export type Condition = 'new' | 'like_new' | 'good' | 'fair';

export type CategoryId =
  | 'phones'
  | 'cars'
  | 'electronics'
  | 'furniture'
  | 'fashion'
  | 'appliances'
  | 'real_estate'
  | 'tools';

export type ListingStatus = 'active' | 'sold' | 'swapped';

export type ModerationStatus = 'approved' | 'pending' | 'rejected';

export type UserRole = 'user' | 'admin';

export type AccountStatus = 'active' | 'suspended';

export type VerificationStatus = 'unverified' | 'pending' | 'verified';

export type ReportReason = 'scam' | 'spam' | 'wrong_price' | 'prohibited' | 'other';

export type ReportStatus = 'open' | 'investigating' | 'resolved' | 'dismissed';

export type NotificationType = 'offer' | 'moderation' | 'verification' | 'system' | 'chat';

export type AuditSeverity = 'info' | 'warning' | 'success';

export type ExchangeStatus =
  | 'pending'
  | 'accepted'
  | 'counter_offer'
  | 'completed'
  | 'declined';

export interface Commune {
  nameAr: string;
  nameFr: string;
}

export interface Wilaya {
  code: string;
  nameAr: string;
  nameFr: string;
  communes: Commune[];
}

export interface Category {
  id: CategoryId;
  nameAr: string;
  nameFr: string;
  icon:
    | 'smartphone'
    | 'car'
    | 'laptop'
    | 'armchair'
    | 'shirt'
    | 'refrigerator'
    | 'building'
    | 'wrench';
}

export interface Seller {
  id: string;
  nameAr: string;
  nameFr: string;
  initials: string;
  avatarColor: string;
  phone: string;
  wilayaCode: string;
  verifiedPhone: boolean;
  verifiedId: boolean;
  rating: number;
  reviewCount: number;
  responseRate: number;
  memberSince: string;
  completedDeals: number;
}

export interface UserProfile extends Seller {
  trustScore: number;
  bioAr: string;
  bioFr: string;
}

export interface AuthUser extends UserProfile {
  email: string;
  passwordHash: string;
  role: UserRole;
  accountStatus: AccountStatus;
  verificationStatus: VerificationStatus;
  verificationNote?: string;
  createdAt: string;
  lastLoginAt?: string;
}

export interface Listing {
  id: string;
  ownerId: string;
  titleAr: string;
  titleFr: string;
  descriptionAr: string;
  descriptionFr: string;
  category: CategoryId;
  type: ListingType;
  condition: Condition;
  priceDzd?: number;
  exchangeForAr?: string;
  exchangeForFr?: string;
  wilayaCode: string;
  communeAr: string;
  communeFr: string;
  images: string[];
  featured?: boolean;
  status: ListingStatus;
  moderationStatus?: ModerationStatus;
  moderationNote?: string;
  views: number;
  createdAt: string;
  seller: Seller;
}

export interface CreateListingInput {
  title: string;
  description: string;
  category: CategoryId;
  type: ListingType;
  condition: Condition;
  priceDzd?: number;
  exchangeFor?: string;
  wilayaCode: string;
  communeAr: string;
  communeFr: string;
  images: string[];
  lang: Language;
}

export interface ExchangeOffer {
  id: string;
  targetListingId: string;
  offeredListingId: string;
  fromUserId: string;
  fromUserNameAr: string;
  fromUserNameFr: string;
  toUserId: string;
  toUserNameAr: string;
  toUserNameFr: string;
  /** Positive = proposer pays cash difference; negative = proposer requests cash difference */
  cashDifferenceDzd: number;
  note: string;
  status: ExchangeStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  createdAt: string;
}

export interface Conversation {
  id: string;
  listingId: string;
  participantIds: string[];
  otherUser: Seller;
  messages: ChatMessage[];
  unreadCount: number;
  updatedAt: string;
}

export interface ListingReport {
  id: string;
  listingId: string;
  reporterId: string;
  reporterNameAr: string;
  reporterNameFr: string;
  reason: ReportReason;
  details: string;
  status: ReportStatus;
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  titleAr: string;
  titleFr: string;
  bodyAr: string;
  bodyFr: string;
  type: NotificationType;
  read: boolean;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorNameAr: string;
  actorNameFr: string;
  actionAr: string;
  actionFr: string;
  targetLabel: string;
  severity: AuditSeverity;
  createdAt: string;
}

export interface PlatformSettings {
  requireListingApproval: boolean;
  allowRegistrations: boolean;
  announcementActive: boolean;
  announcementAr: string;
  announcementFr: string;
  supportPhone: string;
}

export type SortOption = 'newest' | 'price_asc' | 'price_desc' | 'popular';

export interface ListingFilters {
  query: string;
  type: 'all' | ListingType;
  category: 'all' | CategoryId;
  wilayaCode: string;
  sort: SortOption;
}
