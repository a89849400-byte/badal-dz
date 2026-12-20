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

export type SortOption = 'newest' | 'price_asc' | 'price_desc' | 'popular';

export interface ListingFilters {
  query: string;
  type: 'all' | ListingType;
  category: 'all' | CategoryId;
  wilayaCode: string;
  sort: SortOption;
}
