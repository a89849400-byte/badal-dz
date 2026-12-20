import type {
  AppNotification,
  AuditLogEntry,
  AuthUser,
  Conversation,
  CreateListingInput,
  ExchangeOffer,
  ExchangeStatus,
  Listing,
  ListingReport,
  ListingStatus,
  PlatformSettings,
  ReportReason,
  Seller,
} from '../types/marketplace';
import {
  ADMIN_USER,
  CURRENT_USER,
  DEFAULT_PLATFORM_SETTINGS,
  SEED_AUDIT_LOGS,
  SEED_CONVERSATIONS,
  SEED_LISTINGS,
  SEED_NOTIFICATIONS,
  SEED_OFFERS,
  SEED_REPORTS,
  SEED_USERS,
  hashDemoPassword,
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
 * without changing any UI components. Defaults to 'local' (IndexedDB v2 + localStorage).
 */
export const API_PROVIDER = (import.meta.env.VITE_API_PROVIDER as string | undefined) ?? 'local';

const SEED_VERSION = '2026-12-v2';
const SESSION_KEY = 'badaldz-session-uid';
const FAVORITES_PREFIX = 'badaldz-favorites';
const RESET_CODES_KEY = 'badaldz-reset-codes';
const SETTINGS_KEY = 'platform';

const delay = (ms = 110) => new Promise((resolve) => setTimeout(resolve, ms));

let seeded = false;

function toSeller(u: AuthUser, wilayaOverride?: string): Seller {
  return {
    id: u.id,
    nameAr: u.nameAr,
    nameFr: u.nameFr,
    initials: u.initials,
    avatarColor: u.avatarColor,
    phone: u.phone,
    wilayaCode: wilayaOverride ?? u.wilayaCode,
    verifiedPhone: u.verifiedPhone,
    verifiedId: u.verifiedId,
    rating: u.rating,
    reviewCount: u.reviewCount,
    responseRate: u.responseRate,
    memberSince: u.memberSince,
    completedDeals: u.completedDeals,
  };
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DZ';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

const AVATAR_PALETTE = [
  'bg-emerald-600',
  'bg-emerald-700',
  'bg-teal-700',
  'bg-amber-600',
  'bg-amber-700',
  'bg-slate-700',
];

async function ensureSeeded(): Promise<void> {
  if (seeded) return;
  const currentVersion = await getMetaValue<string>('seed_version');
  const existingListings = await getAllRecords<Listing>(STORES.listings);
  const existingUsers = await getAllRecords<AuthUser>(STORES.users);

  if (currentVersion !== SEED_VERSION || existingListings.length === 0 || existingUsers.length === 0) {
    await replaceAllRecords(STORES.listings, SEED_LISTINGS);
    await replaceAllRecords(STORES.offers, SEED_OFFERS);
    await replaceAllRecords(STORES.conversations, SEED_CONVERSATIONS);
    await replaceAllRecords(STORES.users, SEED_USERS);
    await replaceAllRecords(STORES.reports, SEED_REPORTS);
    await replaceAllRecords(STORES.notifications, SEED_NOTIFICATIONS);
    await replaceAllRecords(STORES.auditLogs, SEED_AUDIT_LOGS);
    await putRecord(STORES.settings, { key: SETTINGS_KEY, value: DEFAULT_PLATFORM_SETTINGS });
    await setMetaValue('seed_version', SEED_VERSION);
  }
  seeded = true;
}

function readStoredSessionId(): string | null {
  try {
    return window.localStorage.getItem(SESSION_KEY) ?? window.sessionStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

function writeStoredSessionId(userId: string | null, remember = true): void {
  try {
    window.localStorage.removeItem(SESSION_KEY);
    window.sessionStorage.removeItem(SESSION_KEY);
    if (userId) {
      if (remember) window.localStorage.setItem(SESSION_KEY, userId);
      else window.sessionStorage.setItem(SESSION_KEY, userId);
    }
  } catch {
    // ignore storage errors
  }
}

export const authApi = {
  async getSession(): Promise<AuthUser | null> {
    await ensureSeeded();
    const uid = readStoredSessionId();
    if (!uid) return null;
    const users = await getAllRecords<AuthUser>(STORES.users);
    const user = users.find((u) => u.id === uid);
    if (!user || user.accountStatus === 'suspended') {
      writeStoredSessionId(null);
      return null;
    }
    return user;
  },

  onAuthStateChange(_callback: (user: AuthUser | null) => void): () => void {
    return () => {};
  },

  async login(
    email: string,
    password: string,
    rememberMe = true
  ): Promise<{ user?: AuthUser; error?: 'invalid_credentials' | 'suspended' }> {
    await ensureSeeded();
    await delay(220);
    const normalized = email.trim().toLowerCase();
    const users = await getAllRecords<AuthUser>(STORES.users);
    const found = users.find((u) => u.email.toLowerCase() === normalized);
    if (!found || found.passwordHash !== hashDemoPassword(password)) {
      return { error: 'invalid_credentials' };
    }
    if (found.accountStatus === 'suspended') {
      return { error: 'suspended' };
    }
    const updated: AuthUser = { ...found, lastLoginAt: new Date().toISOString() };
    await putRecord(STORES.users, updated);
    writeStoredSessionId(updated.id, rememberMe);
    return { user: updated };
  },

  async quickLogin(role: 'user' | 'admin'): Promise<AuthUser> {
    await ensureSeeded();
    await delay(180);
    const targetId = role === 'admin' ? ADMIN_USER.id : CURRENT_USER.id;
    const users = await getAllRecords<AuthUser>(STORES.users);
    const found = users.find((u) => u.id === targetId) ?? (role === 'admin' ? ADMIN_USER : SEED_USERS[0]);
    const updated: AuthUser = { ...found, lastLoginAt: new Date().toISOString() };
    await putRecord(STORES.users, updated);
    writeStoredSessionId(updated.id, true);
    return updated;
  },

  async register(input: {
    name: string;
    email: string;
    phone: string;
    wilayaCode: string;
    password: string;
  }): Promise<{
    user?: AuthUser;
    needsEmailVerification?: boolean;
    error?: 'email_taken' | 'registrations_closed';
  }> {
    await ensureSeeded();
    await delay(240);
    const settings = await adminApi.getSettings();
    if (!settings.allowRegistrations) {
      return { error: 'registrations_closed' };
    }
    const normalized = input.email.trim().toLowerCase();
    const users = await getAllRecords<AuthUser>(STORES.users);
    if (users.some((u) => u.email.toLowerCase() === normalized)) {
      return { error: 'email_taken' };
    }
    const now = new Date().toISOString();
    const newUser: AuthUser = {
      id: `usr-${Date.now()}`,
      email: normalized,
      passwordHash: hashDemoPassword(input.password),
      role: 'user',
      accountStatus: 'active',
      verificationStatus: 'unverified',
      nameAr: input.name.trim(),
      nameFr: input.name.trim(),
      initials: getInitials(input.name),
      avatarColor: AVATAR_PALETTE[users.length % AVATAR_PALETTE.length],
      phone: input.phone.trim(),
      wilayaCode: input.wilayaCode,
      verifiedPhone: false,
      verifiedId: false,
      rating: 5.0,
      reviewCount: 0,
      responseRate: 100,
      memberSince: String(new Date().getFullYear()),
      completedDeals: 0,
      trustScore: 72,
      bioAr: 'عضو جديد في منصة بدّل.',
      bioFr: 'Nouveau membre sur BadalDZ.',
      createdAt: now,
      lastLoginAt: now,
    };

    await putRecord(STORES.users, newUser);
    writeStoredSessionId(newUser.id, true);

    await notificationsApi.push({
      userId: newUser.id,
      titleAr: 'مرحباً بك في بدّل!',
      titleFr: 'Bienvenue sur BadalDZ !',
      bodyAr: 'تم إنشاء حسابك بنجاح. وثّق رقم هاتفك وهويتك لرفع نقاط الثقة لديك.',
      bodyFr: 'Votre compte est prêt. Vérifiez votre téléphone et identité pour booster votre score.',
      type: 'system',
    });

    await adminApi.addAuditLog({
      actor: newUser,
      actionAr: 'تسجيل حساب مستخدم جديد',
      actionFr: 'Nouvelle inscription utilisateur',
      targetLabel: newUser.email,
      severity: 'info',
    });

    return { user: newUser };
  },

  async logout(): Promise<void> {
    writeStoredSessionId(null);
  },

  async requestPasswordReset(
    email: string
  ): Promise<{ ok: boolean; demoCode?: string; emailSent?: boolean }> {
    await ensureSeeded();
    await delay(180);
    const normalized = email.trim().toLowerCase();
    const users = await getAllRecords<AuthUser>(STORES.users);
    if (!users.some((u) => u.email.toLowerCase() === normalized)) {
      return { ok: false };
    }
    const demoCode = '482910';
    try {
      const map = JSON.parse(window.sessionStorage.getItem(RESET_CODES_KEY) ?? '{}') as Record<string, string>;
      map[normalized] = demoCode;
      window.sessionStorage.setItem(RESET_CODES_KEY, JSON.stringify(map));
    } catch {
      // ignore
    }
    return { ok: true, demoCode };
  },

  async confirmPasswordReset(email: string, code: string, newPassword: string): Promise<boolean> {
    await ensureSeeded();
    await delay(180);
    const normalized = email.trim().toLowerCase();
    let storedCode = '482910';
    try {
      const map = JSON.parse(window.sessionStorage.getItem(RESET_CODES_KEY) ?? '{}') as Record<string, string>;
      if (map[normalized]) storedCode = map[normalized];
    } catch {
      // ignore
    }
    if (code.trim() !== storedCode) return false;
    const users = await getAllRecords<AuthUser>(STORES.users);
    const found = users.find((u) => u.email.toLowerCase() === normalized);
    if (!found) return false;
    await putRecord(STORES.users, { ...found, passwordHash: hashDemoPassword(newPassword) });
    return true;
  },

  async updateProfile(
    userId: string,
    patch: Partial<Pick<AuthUser, 'nameAr' | 'nameFr' | 'phone' | 'wilayaCode' | 'bioAr' | 'bioFr'>>
  ): Promise<AuthUser | null> {
    await ensureSeeded();
    await delay(140);
    const users = await getAllRecords<AuthUser>(STORES.users);
    const found = users.find((u) => u.id === userId);
    if (!found) return null;
    const updated: AuthUser = {
      ...found,
      ...patch,
      initials: getInitials(patch.nameFr ?? patch.nameAr ?? found.nameFr),
    };
    await putRecord(STORES.users, updated);
    return updated;
  },

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<{ ok: boolean; error?: 'wrong_password' }> {
    await ensureSeeded();
    await delay(160);
    const users = await getAllRecords<AuthUser>(STORES.users);
    const found = users.find((u) => u.id === userId);
    if (!found || found.passwordHash !== hashDemoPassword(currentPassword)) {
      return { ok: false, error: 'wrong_password' };
    }
    await putRecord(STORES.users, { ...found, passwordHash: hashDemoPassword(newPassword) });
    return { ok: true };
  },

  async verifyPhone(userId: string): Promise<AuthUser | null> {
    await ensureSeeded();
    await delay(140);
    const users = await getAllRecords<AuthUser>(STORES.users);
    const found = users.find((u) => u.id === userId);
    if (!found) return null;
    const updated: AuthUser = {
      ...found,
      verifiedPhone: true,
      trustScore: Math.min(100, found.trustScore + (found.verifiedPhone ? 0 : 8)),
    };
    await putRecord(STORES.users, updated);
    await notificationsApi.push({
      userId,
      titleAr: 'تم توثيق رقم هاتفك',
      titleFr: 'Téléphone vérifié',
      bodyAr: 'أصبح رقم هاتفك موثقاً الآن وارتفعت نقاط الثقة الخاصة بحسابك.',
      bodyFr: 'Votre numéro est vérifié et votre score de confiance a augmenté.',
      type: 'verification',
    });
    return updated;
  },

  async submitIdVerification(userId: string, note: string): Promise<AuthUser | null> {
    await ensureSeeded();
    await delay(180);
    const users = await getAllRecords<AuthUser>(STORES.users);
    const found = users.find((u) => u.id === userId);
    if (!found) return null;
    const updated: AuthUser = {
      ...found,
      verificationStatus: 'pending',
      verificationNote: note.trim(),
    };
    await putRecord(STORES.users, updated);
    await notificationsApi.push({
      userId: ADMIN_USER.id,
      titleAr: 'طلب توثيق هوية جديد',
      titleFr: 'Nouvelle demande KYC',
      bodyAr: `${found.nameAr} أرسل طلب توثيق هوية جديد للمراجعة.`,
      bodyFr: `${found.nameFr} a soumis une demande de vérification d’identité.`,
      type: 'verification',
    });
    return updated;
  },
};

export const profileApi = {
  async getFavorites(userId?: string): Promise<string[]> {
    const key = userId ? `${FAVORITES_PREFIX}:${userId}` : FAVORITES_PREFIX;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) return JSON.parse(raw) as string[];
      if (userId === CURRENT_USER.id) {
        const defaults = ['lst-01', 'lst-05'];
        window.localStorage.setItem(key, JSON.stringify(defaults));
        return defaults;
      }
      return [];
    } catch {
      return [];
    }
  },

  async toggleFavorite(listingId: string, userId?: string): Promise<string[]> {
    const key = userId ? `${FAVORITES_PREFIX}:${userId}` : FAVORITES_PREFIX;
    const current = await this.getFavorites(userId);
    const exists = current.includes(listingId);
    const next = exists ? current.filter((id) => id !== listingId) : [listingId, ...current];
    try {
      window.localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
    return next;
  },
};

export const listingsApi = {
  async list(): Promise<Listing[]> {
    await ensureSeeded();
    await delay(120);
    const records = await getAllRecords<Listing>(STORES.listings);
    return records.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  async create(input: CreateListingInput, actor: AuthUser): Promise<Listing> {
    await ensureSeeded();
    await delay(160);
    const settings = await adminApi.getSettings();
    const now = new Date().toISOString();
    const requiresApproval = settings.requireListingApproval && actor.role !== 'admin';

    const newListing: Listing = {
      id: `lst-${Date.now()}`,
      ownerId: actor.id,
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
      moderationStatus: requiresApproval ? 'pending' : 'approved',
      views: 1,
      createdAt: now,
      seller: toSeller(actor, input.wilayaCode),
    };

    await putRecord(STORES.listings, newListing);

    if (requiresApproval) {
      await notificationsApi.push({
        userId: ADMIN_USER.id,
        titleAr: 'إعلان جديد للمراجعة',
        titleFr: 'Nouvelle annonce à valider',
        bodyAr: `${actor.nameAr} نشر: ${input.title}`,
        bodyFr: `${actor.nameFr} a publié : ${input.title}`,
        type: 'moderation',
      });
    }

    return newListing;
  },

  async update(id: string, patch: Partial<Listing>): Promise<Listing | null> {
    await ensureSeeded();
    await delay(100);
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
    await delay(90);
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
    await delay(100);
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
    actor: AuthUser;
  }): Promise<ExchangeOffer> {
    await ensureSeeded();
    await delay(140);
    const now = new Date().toISOString();
    const offer: ExchangeOffer = {
      id: `off-${Date.now()}`,
      targetListingId: params.targetListing.id,
      offeredListingId: params.offeredListing.id,
      fromUserId: params.actor.id,
      fromUserNameAr: params.actor.nameAr,
      fromUserNameFr: params.actor.nameFr,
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
    await notificationsApi.push({
      userId: params.targetListing.ownerId,
      titleAr: 'عرض تبادل جديد',
      titleFr: 'Nouvelle proposition d’échange',
      bodyAr: `${params.actor.nameAr} اقترح تبادلاً على "${params.targetListing.titleAr}".`,
      bodyFr: `${params.actor.nameFr} propose un échange pour "${params.targetListing.titleFr}".`,
      type: 'offer',
    });
    return offer;
  },

  async updateStatus(
    id: string,
    status: ExchangeStatus,
    extra?: { cashDifferenceDzd?: number; note?: string }
  ): Promise<ExchangeOffer | null> {
    await ensureSeeded();
    await delay(110);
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
    await delay(90);
    const records = await getAllRecords<Conversation>(STORES.conversations);
    return records.sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  },

  async startOrGet(listing: Listing, actor: AuthUser): Promise<Conversation> {
    await ensureSeeded();
    const records = await getAllRecords<Conversation>(STORES.conversations);
    const existing = records.find(
      (c) =>
        c.listingId === listing.id &&
        c.participantIds.includes(actor.id) &&
        c.otherUser.id === listing.seller.id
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
      participantIds: [actor.id, listing.seller.id],
      otherUser: listing.seller,
      messages: [],
      unreadCount: 0,
      updatedAt: now,
    };
    await putRecord(STORES.conversations, created);
    return created;
  },

  async sendMessage(
    conversationId: string,
    text: string,
    senderId: string
  ): Promise<Conversation | null> {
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

export const notificationsApi = {
  async listAll(): Promise<AppNotification[]> {
    await ensureSeeded();
    const records = await getAllRecords<AppNotification>(STORES.notifications);
    return records.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  async push(
    input: Omit<AppNotification, 'id' | 'read' | 'createdAt'>
  ): Promise<AppNotification> {
    const notification: AppNotification = {
      ...input,
      id: `ntf-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      read: false,
      createdAt: new Date().toISOString(),
    };
    await putRecord(STORES.notifications, notification);
    return notification;
  },

  async markAllRead(userId: string): Promise<void> {
    const all = await getAllRecords<AppNotification>(STORES.notifications);
    const mine = all.filter((n) => n.userId === userId && !n.read);
    await Promise.all(mine.map((n) => putRecord(STORES.notifications, { ...n, read: true })));
  },
};

export const adminApi = {
  async listUsers(): Promise<AuthUser[]> {
    await ensureSeeded();
    const users = await getAllRecords<AuthUser>(STORES.users);
    return users.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  async updateUser(id: string, patch: Partial<AuthUser>): Promise<AuthUser | null> {
    await ensureSeeded();
    const users = await getAllRecords<AuthUser>(STORES.users);
    const found = users.find((u) => u.id === id);
    if (!found) return null;
    const updated: AuthUser = { ...found, ...patch };
    await putRecord(STORES.users, updated);
    return updated;
  },

  async listReports(): Promise<ListingReport[]> {
    await ensureSeeded();
    const reports = await getAllRecords<ListingReport>(STORES.reports);
    return reports.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  async createReport(input: {
    listingId: string;
    reporter: AuthUser;
    reason: ReportReason;
    details: string;
  }): Promise<ListingReport> {
    await ensureSeeded();
    const now = new Date().toISOString();
    const report: ListingReport = {
      id: `rep-${Date.now()}`,
      listingId: input.listingId,
      reporterId: input.reporter.id,
      reporterNameAr: input.reporter.nameAr,
      reporterNameFr: input.reporter.nameFr,
      reason: input.reason,
      details: input.details.trim(),
      status: 'open',
      createdAt: now,
      updatedAt: now,
    };
    await putRecord(STORES.reports, report);
    await notificationsApi.push({
      userId: ADMIN_USER.id,
      titleAr: 'بلاغ جديد عن إعلان',
      titleFr: 'Nouveau signalement d’annonce',
      bodyAr: `قام ${input.reporter.nameAr} بالإبلاغ عن إعلان للمراجعة.`,
      bodyFr: `${input.reporter.nameFr} a signalé une annonce à examiner.`,
      type: 'moderation',
    });
    return report;
  },

  async updateReport(id: string, patch: Partial<ListingReport>): Promise<ListingReport | null> {
    await ensureSeeded();
    const reports = await getAllRecords<ListingReport>(STORES.reports);
    const found = reports.find((r) => r.id === id);
    if (!found) return null;
    const updated: ListingReport = { ...found, ...patch, updatedAt: new Date().toISOString() };
    await putRecord(STORES.reports, updated);
    return updated;
  },

  async listAuditLogs(): Promise<AuditLogEntry[]> {
    await ensureSeeded();
    const logs = await getAllRecords<AuditLogEntry>(STORES.auditLogs);
    return logs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  async addAuditLog(input: {
    actor: AuthUser;
    actionAr: string;
    actionFr: string;
    targetLabel: string;
    severity: AuditLogEntry['severity'];
  }): Promise<AuditLogEntry> {
    const entry: AuditLogEntry = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      actorId: input.actor.id,
      actorNameAr: input.actor.nameAr,
      actorNameFr: input.actor.nameFr,
      actionAr: input.actionAr,
      actionFr: input.actionFr,
      targetLabel: input.targetLabel,
      severity: input.severity,
      createdAt: new Date().toISOString(),
    };
    await putRecord(STORES.auditLogs, entry);
    return entry;
  },

  async getSettings(): Promise<PlatformSettings> {
    await ensureSeeded();
    const records = await getAllRecords<{ key: string; value: PlatformSettings }>(STORES.settings);
    const found = records.find((r) => r.key === SETTINGS_KEY);
    return found?.value ?? DEFAULT_PLATFORM_SETTINGS;
  },

  async updateSettings(patch: Partial<PlatformSettings>): Promise<PlatformSettings> {
    const current = await this.getSettings();
    const next: PlatformSettings = { ...current, ...patch };
    await putRecord(STORES.settings, { key: SETTINGS_KEY, value: next });
    return next;
  },

  async resetDemoDatabase(): Promise<void> {
    await replaceAllRecords(STORES.listings, SEED_LISTINGS);
    await replaceAllRecords(STORES.offers, SEED_OFFERS);
    await replaceAllRecords(STORES.conversations, SEED_CONVERSATIONS);
    await replaceAllRecords(STORES.users, SEED_USERS);
    await replaceAllRecords(STORES.reports, SEED_REPORTS);
    await replaceAllRecords(STORES.notifications, SEED_NOTIFICATIONS);
    await replaceAllRecords(STORES.auditLogs, SEED_AUDIT_LOGS);
    await putRecord(STORES.settings, { key: SETTINGS_KEY, value: DEFAULT_PLATFORM_SETTINGS });
    await setMetaValue('seed_version', SEED_VERSION);
  },
};
