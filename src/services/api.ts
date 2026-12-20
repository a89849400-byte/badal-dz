import type {
  Conversation,
  CreateListingInput,
  ExchangeOffer,
  ExchangeStatus,
  Listing,
  ListingStatus,
  Seller,
  UserProfile,
} from '../types/marketplace';
import {
  CURRENT_USER,
  SEED_CONVERSATIONS,
  SEED_LISTINGS,
  SEED_OFFERS,
} from '../data/seedData';
import {
  STORES,
  deleteRecord,
  getAllRecords,
  getMetaValue,
  putRecord,
  replaceAllRecords,
  setMetaValue,
} from './storage';

/**
 * Provider-switchable API Layer.
 * Set VITE_API_PROVIDER=supabase | firebase | rest in .env to plug in a remote backend
 * without changing any UI components. Defaults to 'local' (IndexedDB + localStorage).
 */
export const API_PROVIDER = (import.meta.env.VITE_API_PROVIDER as string | undefined) ?? 'local';

const SEED_VERSION = '2026-12-v1';
const FAVORITES_KEY = 'badaldz-favorites';

const delay = (ms = 140) => new Promise((resolve) => setTimeout(resolve, ms));

let seeded = false;

async function ensureSeeded(): Promise<void> {
  if (seeded) return;
  const currentVersion = await getMetaValue<string>('seed_version');
  const existingListings = await getAllRecords<Listing>(STORES.listings);

  if (currentVersion !== SEED_VERSION || existingListings.length === 0) {
    await replaceAllRecords(STORES.listings, SEED_LISTINGS);
    await replaceAllRecords(STORES.offers, SEED_OFFERS);
    await replaceAllRecords(STORES.conversations, SEED_CONVERSATIONS);
    await setMetaValue('seed_version', SEED_VERSION);
  }
  seeded = true;
}

export const profileApi = {
  async getCurrentUser(): Promise<UserProfile> {
    await delay(60);
    return CURRENT_USER;
  },

  async getFavorites(): Promise<string[]> {
    try {
      const raw = window.localStorage.getItem(FAVORITES_KEY);
      if (raw) return JSON.parse(raw) as string[];
      const defaults = ['lst-01', 'lst-05'];
      window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(defaults));
      return defaults;
    } catch {
      return [];
    }
  },

  async toggleFavorite(listingId: string): Promise<string[]> {
    const current = await this.getFavorites();
    const exists = current.includes(listingId);
    const next = exists ? current.filter((id) => id !== listingId) : [listingId, ...current];
    try {
      window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
    return next;
  },
};

export const listingsApi = {
  async list(): Promise<Listing[]> {
    await ensureSeeded();
    await delay(150);
    const records = await getAllRecords<Listing>(STORES.listings);
    return records.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  async create(input: CreateListingInput): Promise<Listing> {
    await ensureSeeded();
    await delay(180);
    const now = new Date().toISOString();
    const seller: Seller = {
      id: CURRENT_USER.id,
      nameAr: CURRENT_USER.nameAr,
      nameFr: CURRENT_USER.nameFr,
      initials: CURRENT_USER.initials,
      avatarColor: CURRENT_USER.avatarColor,
      phone: CURRENT_USER.phone,
      wilayaCode: input.wilayaCode,
      verifiedPhone: CURRENT_USER.verifiedPhone,
      verifiedId: CURRENT_USER.verifiedId,
      rating: CURRENT_USER.rating,
      reviewCount: CURRENT_USER.reviewCount,
      responseRate: CURRENT_USER.responseRate,
      memberSince: CURRENT_USER.memberSince,
      completedDeals: CURRENT_USER.completedDeals,
    };

    const newListing: Listing = {
      id: `lst-${Date.now()}`,
      ownerId: CURRENT_USER.id,
      titleAr: input.title,
      titleFr: input.title,
      descriptionAr: input.description,
      descriptionFr: input.description,
      category: input.category,
      type: input.type,
      condition: input.condition,
      priceDzd: input.type === 'sale' || input.type === 'both' ? input.priceDzd : undefined,
      exchangeForAr:
        input.type === 'exchange' || input.type === 'both' ? input.exchangeFor : undefined,
      exchangeForFr:
        input.type === 'exchange' || input.type === 'both' ? input.exchangeFor : undefined,
      wilayaCode: input.wilayaCode,
      communeAr: input.communeAr,
      communeFr: input.communeFr,
      images:
        input.images.length > 0
          ? input.images
          : [`${import.meta.env.BASE_URL}images/oak_desk.webp`],
      featured: false,
      status: 'active',
      views: 1,
      createdAt: now,
      seller,
    };

    await putRecord(STORES.listings, newListing);
    return newListing;
  },

  async update(id: string, patch: Partial<Listing>): Promise<Listing | null> {
    await ensureSeeded();
    await delay(120);
    const records = await getAllRecords<Listing>(STORES.listings);
    const target = records.find((item) => item.id === id);
    if (!target) return null;
    const updated: Listing = { ...target, ...patch };
    await putRecord(STORES.listings, updated);
    return updated;
  },

  async updateStatus(id: string, status: ListingStatus): Promise<Listing | null> {
    return this.update(id, { status });
  },

  async remove(id: string): Promise<void> {
    await ensureSeeded();
    await delay(100);
    await deleteRecord(STORES.listings, id);
  },

  async incrementViews(id: string): Promise<void> {
    const records = await getAllRecords<Listing>(STORES.listings);
    const target = records.find((item) => item.id === id);
    if (!target) return;
    await putRecord(STORES.listings, { ...target, views: target.views + 1 });
  },
};

export const exchangesApi = {
  async list(): Promise<ExchangeOffer[]> {
    await ensureSeeded();
    await delay(120);
    const records = await getAllRecords<ExchangeOffer>(STORES.offers);
    return records.sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  },

  async create(params: {
    targetListing: Listing;
    offeredListing: Listing;
    cashDifferenceDzd: number;
    note: string;
  }): Promise<ExchangeOffer> {
    await ensureSeeded();
    await delay(160);
    const now = new Date().toISOString();
    const offer: ExchangeOffer = {
      id: `off-${Date.now()}`,
      targetListingId: params.targetListing.id,
      offeredListingId: params.offeredListing.id,
      fromUserId: CURRENT_USER.id,
      fromUserNameAr: CURRENT_USER.nameAr,
      fromUserNameFr: CURRENT_USER.nameFr,
      toUserId: params.targetListing.ownerId,
      toUserNameAr: params.targetListing.seller.nameAr,
      toUserNameFr: params.targetListing.seller.nameFr,
      cashDifferenceDzd: params.cashDifferenceDzd,
      note: params.note,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };
    await putRecord(STORES.offers, offer);
    return offer;
  },

  async updateStatus(
    id: string,
    status: ExchangeStatus,
    extra?: { cashDifferenceDzd?: number; note?: string }
  ): Promise<ExchangeOffer | null> {
    await ensureSeeded();
    await delay(120);
    const records = await getAllRecords<ExchangeOffer>(STORES.offers);
    const target = records.find((o) => o.id === id);
    if (!target) return null;
    const updated: ExchangeOffer = {
      ...target,
      status,
      cashDifferenceDzd: extra?.cashDifferenceDzd ?? target.cashDifferenceDzd,
      note: extra?.note ?? target.note,
      updatedAt: new Date().toISOString(),
    };
    await putRecord(STORES.offers, updated);
    return updated;
  },
};

export const chatApi = {
  async list(): Promise<Conversation[]> {
    await ensureSeeded();
    await delay(110);
    const records = await getAllRecords<Conversation>(STORES.conversations);
    return records.sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  },

  async startOrGet(listing: Listing): Promise<Conversation> {
    await ensureSeeded();
    const records = await getAllRecords<Conversation>(STORES.conversations);
    const existing = records.find(
      (c) => c.listingId === listing.id && c.otherUser.id === listing.seller.id
    );
    if (existing) {
      if (existing.unreadCount > 0) {
        const cleared = { ...existing, unreadCount: 0 };
        await putRecord(STORES.conversations, cleared);
        return cleared;
      }
      return existing;
    }

    const now = new Date().toISOString();
    const created: Conversation = {
      id: `conv-${Date.now()}`,
      listingId: listing.id,
      participantIds: [CURRENT_USER.id, listing.seller.id],
      otherUser: listing.seller,
      messages: [],
      unreadCount: 0,
      updatedAt: now,
    };
    await putRecord(STORES.conversations, created);
    return created;
  },

  async sendMessage(conversationId: string, text: string, senderId = CURRENT_USER.id): Promise<Conversation | null> {
    await ensureSeeded();
    const records = await getAllRecords<Conversation>(STORES.conversations);
    const target = records.find((c) => c.id === conversationId);
    if (!target) return null;

    const now = new Date().toISOString();
    const updated: Conversation = {
      ...target,
      messages: [
        ...target.messages,
        {
          id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          senderId,
          text,
          createdAt: now,
        },
      ],
      unreadCount: 0,
      updatedAt: now,
    };
    await putRecord(STORES.conversations, updated);
    return updated;
  },

  async markRead(conversationId: string): Promise<void> {
    const records = await getAllRecords<Conversation>(STORES.conversations);
    const target = records.find((c) => c.id === conversationId);
    if (!target || target.unreadCount === 0) return;
    await putRecord(STORES.conversations, { ...target, unreadCount: 0 });
  },
};
