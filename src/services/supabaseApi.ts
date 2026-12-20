import type {
  AppNotification,
  AuditLogEntry,
  AuthUser,
  CategoryId,
  Condition,
  Conversation,
  CreateListingInput,
  ExchangeOffer,
  ExchangeStatus,
  Listing,
  ListingReport,
  ListingStatus,
  ListingType,
  ModerationStatus,
  NotificationType,
  PlatformSettings,
  ReportReason,
  ReportStatus,
  Seller,
} from '../types/marketplace';
import { DEFAULT_PLATFORM_SETTINGS } from '../data/seedData';
import { supabase } from '../lib/supabase';

function requireClient() {
  if (!supabase) throw new Error('Supabase client is not configured');
  return supabase;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DZ';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

// ----------------------------------------------------------------------------
// Row Mappers
// ----------------------------------------------------------------------------

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapProfileRow(row: any): AuthUser {
  return {
    id: row.id,
    email: row.email ?? '',
    passwordHash: '',
    role: row.role === 'admin' ? 'admin' : 'user',
    accountStatus: row.account_status === 'suspended' ? 'suspended' : 'active',
    verificationStatus: (row.verification_status ?? 'unverified') as AuthUser['verificationStatus'],
    verificationNote: row.verification_note ?? undefined,
    nameAr: row.name_ar ?? row.name_fr ?? 'عضو بدّل',
    nameFr: row.name_fr ?? row.name_ar ?? 'Membre BadalDZ',
    initials: row.initials ?? getInitials(row.name_fr ?? row.name_ar ?? 'DZ'),
    avatarColor: row.avatar_color ?? 'bg-emerald-600',
    phone: row.phone ?? '',
    wilayaCode: row.wilaya_code ?? '16',
    verifiedPhone: Boolean(row.verified_phone),
    verifiedId: Boolean(row.verified_id),
    rating: Number(row.rating ?? 5),
    reviewCount: Number(row.review_count ?? 0),
    responseRate: Number(row.response_rate ?? 100),
    memberSince: String(row.member_since ?? new Date().getFullYear()),
    completedDeals: Number(row.completed_deals ?? 0),
    trustScore: Number(row.trust_score ?? 72),
    bioAr: row.bio_ar ?? '',
    bioFr: row.bio_fr ?? '',
    createdAt: row.created_at ?? new Date().toISOString(),
    lastLoginAt: row.last_login_at ?? undefined,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function rowToSeller(row: any, fallbackWilaya = '16'): Seller {
  if (!row) {
    return {
      id: 'unknown',
      nameAr: 'عضو بدّل',
      nameFr: 'Membre BadalDZ',
      initials: 'DZ',
      avatarColor: 'bg-emerald-600',
      phone: '',
      wilayaCode: fallbackWilaya,
      verifiedPhone: false,
      verifiedId: false,
      rating: 5,
      reviewCount: 0,
      responseRate: 100,
      memberSince: String(new Date().getFullYear()),
      completedDeals: 0,
    };
  }
  const u = mapProfileRow(row);
  return {
    id: u.id,
    nameAr: u.nameAr,
    nameFr: u.nameFr,
    initials: u.initials,
    avatarColor: u.avatarColor,
    phone: u.phone,
    wilayaCode: u.wilayaCode,
    verifiedPhone: u.verifiedPhone,
    verifiedId: u.verifiedId,
    rating: u.rating,
    reviewCount: u.reviewCount,
    responseRate: u.responseRate,
    memberSince: u.memberSince,
    completedDeals: u.completedDeals,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapListingRow(row: any): Listing {
  return {
    id: row.id,
    ownerId: row.owner_id,
    titleAr: row.title_ar,
    titleFr: row.title_fr,
    descriptionAr: row.description_ar ?? '',
    descriptionFr: row.description_fr ?? '',
    category: row.category as CategoryId,
    type: row.type as ListingType,
    condition: row.condition as Condition,
    priceDzd: row.price_dzd !== null && row.price_dzd !== undefined ? Number(row.price_dzd) : undefined,
    exchangeForAr: row.exchange_for_ar ?? undefined,
    exchangeForFr: row.exchange_for_fr ?? undefined,
    wilayaCode: row.wilaya_code,
    communeAr: row.commune_ar ?? '',
    communeFr: row.commune_fr ?? '',
    images: Array.isArray(row.images) ? row.images : [],
    featured: Boolean(row.featured),
    status: (row.status ?? 'active') as ListingStatus,
    moderationStatus: (row.moderation_status ?? 'approved') as ModerationStatus,
    moderationNote: row.moderation_note ?? undefined,
    views: Number(row.views ?? 0),
    createdAt: row.created_at ?? new Date().toISOString(),
    seller: rowToSeller(row.seller ?? row.profiles, row.wilaya_code),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapOfferRow(row: any): ExchangeOffer {
  const from = row.from_profile;
  const to = row.to_profile;
  return {
    id: row.id,
    targetListingId: row.target_listing_id,
    offeredListingId: row.offered_listing_id,
    fromUserId: row.from_user_id,
    fromUserNameAr: from?.name_ar ?? 'عضو',
    fromUserNameFr: from?.name_fr ?? 'Membre',
    toUserId: row.to_user_id,
    toUserNameAr: to?.name_ar ?? 'عضو',
    toUserNameFr: to?.name_fr ?? 'Membre',
    cashDifferenceDzd: Number(row.cash_difference_dzd ?? 0),
    note: row.note ?? '',
    status: (row.status ?? 'pending') as ExchangeStatus,
    createdAt: row.created_at ?? new Date().toISOString(),
    updatedAt: row.updated_at ?? new Date().toISOString(),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapReportRow(row: any): ListingReport {
  return {
    id: row.id,
    listingId: row.listing_id,
    reporterId: row.reporter_id,
    reporterNameAr: row.reporter?.name_ar ?? 'مستخدم',
    reporterNameFr: row.reporter?.name_fr ?? 'Utilisateur',
    reason: row.reason as ReportReason,
    details: row.details ?? '',
    status: (row.status ?? 'open') as ReportStatus,
    adminNote: row.admin_note ?? undefined,
    createdAt: row.created_at ?? new Date().toISOString(),
    updatedAt: row.updated_at ?? new Date().toISOString(),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapNotificationRow(row: any): AppNotification {
  return {
    id: row.id,
    userId: row.user_id,
    titleAr: row.title_ar,
    titleFr: row.title_fr,
    bodyAr: row.body_ar,
    bodyFr: row.body_fr,
    type: (row.type ?? 'system') as NotificationType,
    read: Boolean(row.read),
    createdAt: row.created_at ?? new Date().toISOString(),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapAuditLogRow(row: any): AuditLogEntry {
  return {
    id: row.id,
    actorId: row.actor_id ?? '',
    actorNameAr: row.actor_name_ar,
    actorNameFr: row.actor_name_fr,
    actionAr: row.action_ar,
    actionFr: row.action_fr,
    targetLabel: row.target_label,
    severity: (row.severity ?? 'info') as AuditLogEntry['severity'],
    createdAt: row.created_at ?? new Date().toISOString(),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapSettingsRow(row: any): PlatformSettings {
  if (!row) return DEFAULT_PLATFORM_SETTINGS;
  return {
    requireListingApproval: Boolean(row.require_listing_approval),
    allowRegistrations: row.allow_registrations !== false,
    announcementActive: Boolean(row.announcement_active),
    announcementAr: row.announcement_ar ?? DEFAULT_PLATFORM_SETTINGS.announcementAr,
    announcementFr: row.announcement_fr ?? DEFAULT_PLATFORM_SETTINGS.announcementFr,
    supportPhone: row.support_phone ?? DEFAULT_PLATFORM_SETTINGS.supportPhone,
  };
}

// ----------------------------------------------------------------------------
// Storage Image Upload Helper
// ----------------------------------------------------------------------------

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/data:(.*?);base64/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/webp';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export async function uploadListingImages(images: string[], userId: string): Promise<string[]> {
  const sb = requireClient();
  const results: string[] = [];

  for (let i = 0; i < images.length; i++) {
    const src = images[i];
    if (!src.startsWith('data:image/')) {
      results.push(src);
      continue;
    }

    const blob = dataUrlToBlob(src);
    const ext = blob.type.includes('png') ? 'png' : blob.type.includes('jpeg') ? 'jpg' : 'webp';
    const path = `${userId}/${Date.now()}-${i}.${ext}`;

    const { error } = await sb.storage.from('listing-images').upload(path, blob, {
      contentType: blob.type,
      upsert: false,
    });

    if (error) {
      throw new Error(error.message);
    }

    const { data: pub } = sb.storage.from('listing-images').getPublicUrl(path);
    results.push(pub.publicUrl);
  }

  return results;
}

// ----------------------------------------------------------------------------
// Supabase Auth API
// ----------------------------------------------------------------------------

export const supabaseAuthApi = {
  async getSession(): Promise<AuthUser | null> {
    const sb = requireClient();
    const {
      data: { session },
    } = await sb.auth.getSession();
    if (!session?.user) return null;

    const { data: profile, error } = await sb
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .single();

    if (error || !profile) return null;
    const mapped = mapProfileRow(profile);
    if (mapped.accountStatus === 'suspended') {
      await sb.auth.signOut();
      return null;
    }
    return mapped;
  },

  onAuthStateChange(callback: (user: AuthUser | null) => void): () => void {
    const sb = requireClient();
    const {
      data: { subscription },
    } = sb.auth.onAuthStateChange(async (_event, session) => {
      if (!session?.user) {
        callback(null);
        return;
      }
      const { data: profile } = await sb
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single();
      callback(profile ? mapProfileRow(profile) : null);
    });
    return () => subscription.unsubscribe();
  },

  async login(
    email: string,
    password: string
  ): Promise<{ user?: AuthUser; error?: 'invalid_credentials' | 'suspended' }> {
    const sb = requireClient();
    const { data, error } = await sb.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error || !data.user) {
      return { error: 'invalid_credentials' };
    }
    const { data: profile } = await sb
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .single();
    if (!profile) {
      return { error: 'invalid_credentials' };
    }
    const mapped = mapProfileRow(profile);
    if (mapped.accountStatus === 'suspended') {
      await sb.auth.signOut();
      return { error: 'suspended' };
    }
    await sb
      .from('profiles')
      .update({ last_login_at: new Date().toISOString() })
      .eq('id', mapped.id);
    return { user: mapped };
  },

  async quickLogin(_role: 'user' | 'admin'): Promise<AuthUser> {
    throw new Error('Quick demo login is disabled in live Supabase mode');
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
    const sb = requireClient();
    const settings = await supabaseAdminApi.getSettings();
    if (!settings.allowRegistrations) {
      return { error: 'registrations_closed' };
    }

    const { data, error } = await sb.auth.signUp({
      email: input.email.trim().toLowerCase(),
      password: input.password,
      options: {
        data: {
          full_name: input.name.trim(),
          phone: input.phone.trim(),
          wilaya_code: input.wilayaCode,
        },
        emailRedirectTo: `${window.location.origin}${window.location.pathname}`,
      },
    });

    if (error) {
      if (error.message.toLowerCase().includes('already')) {
        return { error: 'email_taken' };
      }
      return { error: 'email_taken' };
    }

    if (!data.session || !data.user) {
      return { needsEmailVerification: true };
    }

    const { data: profile } = await sb
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .single();

    return { user: profile ? mapProfileRow(profile) : undefined };
  },

  async logout(): Promise<void> {
    const sb = requireClient();
    await sb.auth.signOut();
  },

  async requestPasswordReset(email: string): Promise<{ ok: boolean; emailSent?: boolean }> {
    const sb = requireClient();
    const { error } = await sb.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}${window.location.pathname}#/login`,
    });
    if (error) return { ok: false };
    return { ok: true, emailSent: true };
  },

  async confirmPasswordReset(_email: string, _code: string, _newPassword: string): Promise<boolean> {
    return false;
  },

  async updateProfile(
    userId: string,
    patch: Partial<Pick<AuthUser, 'nameAr' | 'nameFr' | 'phone' | 'wilayaCode' | 'bioAr' | 'bioFr'>>
  ): Promise<AuthUser | null> {
    const sb = requireClient();
    const dbPatch: Record<string, unknown> = {};
    if (patch.nameAr !== undefined) dbPatch.name_ar = patch.nameAr;
    if (patch.nameFr !== undefined) dbPatch.name_fr = patch.nameFr;
    if (patch.nameFr || patch.nameAr) dbPatch.initials = getInitials(patch.nameFr ?? patch.nameAr ?? 'DZ');
    if (patch.phone !== undefined) dbPatch.phone = patch.phone;
    if (patch.wilayaCode !== undefined) dbPatch.wilaya_code = patch.wilayaCode;
    if (patch.bioAr !== undefined) dbPatch.bio_ar = patch.bioAr;
    if (patch.bioFr !== undefined) dbPatch.bio_fr = patch.bioFr;

    const { data, error } = await sb
      .from('profiles')
      .update(dbPatch)
      .eq('id', userId)
      .select('*')
      .single();
    if (error || !data) return null;
    return mapProfileRow(data);
  },

  async changePassword(
    _userId: string,
    _currentPassword: string,
    newPassword: string
  ): Promise<{ ok: boolean; error?: 'wrong_password' }> {
    const sb = requireClient();
    const { error } = await sb.auth.updateUser({ password: newPassword });
    if (error) return { ok: false, error: 'wrong_password' };
    return { ok: true };
  },

  async verifyPhone(userId: string): Promise<AuthUser | null> {
    const sb = requireClient();
    const { data: existing } = await sb
      .from('profiles')
      .select('trust_score, verified_phone')
      .eq('id', userId)
      .single();
    const nextTrust = existing && !existing.verified_phone ? Math.min(100, (existing.trust_score ?? 72) + 8) : existing?.trust_score ?? 80;

    const { data, error } = await sb
      .from('profiles')
      .update({ verified_phone: true, trust_score: nextTrust })
      .eq('id', userId)
      .select('*')
      .single();
    if (error || !data) return null;
    return mapProfileRow(data);
  },

  async submitIdVerification(userId: string, note: string): Promise<AuthUser | null> {
    const sb = requireClient();
    const { data, error } = await sb
      .from('profiles')
      .update({ verification_status: 'pending', verification_note: note.trim() })
      .eq('id', userId)
      .select('*')
      .single();
    if (error || !data) return null;

    const mapped = mapProfileRow(data);
    await sb.rpc('notify_admins', {
      p_title_ar: 'طلب توثيق هوية جديد',
      p_title_fr: 'Nouvelle demande KYC',
      p_body_ar: `${mapped.nameAr} أرسل طلب توثيق هوية جديد للمراجعة.`,
      p_body_fr: `${mapped.nameFr} a soumis une demande de vérification d’identité.`,
      p_type: 'verification',
    });

    return mapped;
  },
};

// ----------------------------------------------------------------------------
// Profile / Favorites API
// ----------------------------------------------------------------------------

export const supabaseProfileApi = {
  async getFavorites(userId?: string): Promise<string[]> {
    if (!userId) return [];
    const sb = requireClient();
    const { data, error } = await sb
      .from('favorites')
      .select('listing_id')
      .eq('user_id', userId);
    if (error || !data) return [];
    return data.map((row) => row.listing_id as string);
  },

  async toggleFavorite(listingId: string, userId?: string): Promise<string[]> {
    if (!userId) return [];
    const sb = requireClient();
    const current = await this.getFavorites(userId);
    if (current.includes(listingId)) {
      await sb.from('favorites').delete().eq('user_id', userId).eq('listing_id', listingId);
      return current.filter((id) => id !== listingId);
    }
    await sb.from('favorites').insert({ user_id: userId, listing_id: listingId });
    return [listingId, ...current];
  },
};

// ----------------------------------------------------------------------------
// Listings API
// ----------------------------------------------------------------------------

export const supabaseListingsApi = {
  async list(): Promise<Listing[]> {
    const sb = requireClient();
    const { data, error } = await sb
      .from('listings')
      .select('*, seller:profiles!owner_id(*)')
      .order('created_at', { ascending: false });
    if (error || !data) return [];
    return data.map(mapListingRow);
  },

  async create(input: CreateListingInput, actor: AuthUser): Promise<Listing> {
    const sb = requireClient();
    const settings = await supabaseAdminApi.getSettings();
    const requiresApproval = settings.requireListingApproval && actor.role !== 'admin';
    const uploadedImages =
      input.images.length > 0
        ? await uploadListingImages(input.images, actor.id)
        : [`${import.meta.env.BASE_URL}images/oak_desk.webp`];

    const { data, error } = await sb
      .from('listings')
      .insert({
        owner_id: actor.id,
        title_ar: input.title,
        title_fr: input.title,
        description_ar: input.description,
        description_fr: input.description,
        category: input.category,
        type: input.type,
        condition: input.condition,
        price_dzd: input.type === 'sale' || input.type === 'both' ? input.priceDzd ?? null : null,
        exchange_for_ar: input.type === 'exchange' || input.type === 'both' ? input.exchangeFor ?? null : null,
        exchange_for_fr: input.type === 'exchange' || input.type === 'both' ? input.exchangeFor ?? null : null,
        wilaya_code: input.wilayaCode,
        commune_ar: input.communeAr,
        commune_fr: input.communeFr,
        images: uploadedImages,
        status: 'active',
        moderation_status: requiresApproval ? 'pending' : 'approved',
      })
      .select('*, seller:profiles!owner_id(*)')
      .single();

    if (error || !data) throw new Error(error?.message ?? 'Failed to create listing');

    if (requiresApproval) {
      await sb.rpc('notify_admins', {
        p_title_ar: 'إعلان جديد للمراجعة',
        p_title_fr: 'Nouvelle annonce à valider',
        p_body_ar: `${actor.nameAr} نشر: ${input.title}`,
        p_body_fr: `${actor.nameFr} a publié : ${input.title}`,
        p_type: 'moderation',
      });
    }

    return mapListingRow(data);
  },

  async update(id: string, patch: Partial<Listing>): Promise<Listing | null> {
    const sb = requireClient();
    const dbPatch: Record<string, unknown> = {};
    if (patch.titleAr !== undefined) dbPatch.title_ar = patch.titleAr;
    if (patch.titleFr !== undefined) dbPatch.title_fr = patch.titleFr;
    if (patch.descriptionAr !== undefined) dbPatch.description_ar = patch.descriptionAr;
    if (patch.descriptionFr !== undefined) dbPatch.description_fr = patch.descriptionFr;
    if (patch.category !== undefined) dbPatch.category = patch.category;
    if (patch.type !== undefined) dbPatch.type = patch.type;
    if (patch.condition !== undefined) dbPatch.condition = patch.condition;
    if (patch.priceDzd !== undefined) dbPatch.price_dzd = patch.priceDzd;
    if (patch.exchangeForAr !== undefined) dbPatch.exchange_for_ar = patch.exchangeForAr;
    if (patch.exchangeForFr !== undefined) dbPatch.exchange_for_fr = patch.exchangeForFr;
    if (patch.wilayaCode !== undefined) dbPatch.wilaya_code = patch.wilayaCode;
    if (patch.communeAr !== undefined) dbPatch.commune_ar = patch.communeAr;
    if (patch.communeFr !== undefined) dbPatch.commune_fr = patch.communeFr;
    if (patch.images !== undefined) dbPatch.images = patch.images;
    if (patch.featured !== undefined) dbPatch.featured = patch.featured;
    if (patch.status !== undefined) dbPatch.status = patch.status;
    if (patch.moderationStatus !== undefined) dbPatch.moderation_status = patch.moderationStatus;
    if (patch.moderationNote !== undefined) dbPatch.moderation_note = patch.moderationNote;

    const { data, error } = await sb
      .from('listings')
      .update(dbPatch)
      .eq('id', id)
      .select('*, seller:profiles!owner_id(*)')
      .single();
    if (error || !data) return null;
    return mapListingRow(data);
  },

  async updateStatus(id: string, status: ListingStatus): Promise<Listing | null> {
    return this.update(id, { status });
  },

  async remove(id: string): Promise<void> {
    const sb = requireClient();
    await sb.from('listings').delete().eq('id', id);
  },

  async incrementViews(id: string): Promise<void> {
    const sb = requireClient();
    await sb.rpc('increment_listing_views', { target_id: id });
  },
};

// ----------------------------------------------------------------------------
// Exchange Offers API
// ----------------------------------------------------------------------------

export const supabaseExchangesApi = {
  async list(): Promise<ExchangeOffer[]> {
    const sb = requireClient();
    const { data: sessionData } = await sb.auth.getSession();
    if (!sessionData.session) return [];

    const { data, error } = await sb
      .from('exchange_offers')
      .select('*, from_profile:profiles!from_user_id(*), to_profile:profiles!to_user_id(*)')
      .order('updated_at', { ascending: false });
    if (error || !data) return [];
    return data.map(mapOfferRow);
  },

  async create(params: {
    targetListing: Listing;
    offeredListing: Listing;
    cashDifferenceDzd: number;
    note: string;
    actor: AuthUser;
  }): Promise<ExchangeOffer> {
    const sb = requireClient();
    const { data, error } = await sb
      .from('exchange_offers')
      .insert({
        target_listing_id: params.targetListing.id,
        offered_listing_id: params.offeredListing.id,
        from_user_id: params.actor.id,
        to_user_id: params.targetListing.ownerId,
        cash_difference_dzd: params.cashDifferenceDzd,
        note: params.note,
        status: 'pending',
      })
      .select('*, from_profile:profiles!from_user_id(*), to_profile:profiles!to_user_id(*)')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to create exchange offer');

    await supabaseNotificationsApi.push({
      userId: params.targetListing.ownerId,
      titleAr: 'عرض تبادل جديد',
      titleFr: 'Nouvelle proposition d’échange',
      bodyAr: `${params.actor.nameAr} اقترح تبادلاً على "${params.targetListing.titleAr}".`,
      bodyFr: `${params.actor.nameFr} propose un échange pour "${params.targetListing.titleFr}".`,
      type: 'offer',
    });

    return mapOfferRow(data);
  },

  async updateStatus(
    id: string,
    status: ExchangeStatus,
    extra?: { cashDifferenceDzd?: number; note?: string }
  ): Promise<ExchangeOffer | null> {
    const sb = requireClient();
    const patch: Record<string, unknown> = {
      status,
      updated_at: new Date().toISOString(),
    };
    if (extra?.cashDifferenceDzd !== undefined) patch.cash_difference_dzd = extra.cashDifferenceDzd;
    if (extra?.note !== undefined) patch.note = extra.note;

    const { data, error } = await sb
      .from('exchange_offers')
      .update(patch)
      .eq('id', id)
      .select('*, from_profile:profiles!from_user_id(*), to_profile:profiles!to_user_id(*)')
      .single();
    if (error || !data) return null;
    return mapOfferRow(data);
  },
};

// ----------------------------------------------------------------------------
// Chat / Messages API + Realtime
// ----------------------------------------------------------------------------

export const supabaseChatApi = {
  async list(): Promise<Conversation[]> {
    const sb = requireClient();
    const { data: sessionData } = await sb.auth.getSession();
    const uid = sessionData.session?.user.id;
    if (!uid) return [];

    const { data, error } = await sb
      .from('conversations')
      .select(
        '*, buyer:profiles!buyer_id(*), seller:profiles!seller_id(*), messages(*)'
      )
      .order('updated_at', { ascending: false });
    if (error || !data) return [];

    return data.map((row) => {
      const otherRow = row.buyer_id === uid ? row.seller : row.buyer;
      const msgs = Array.isArray(row.messages)
        ? [...row.messages].sort(
            (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
          )
        : [];
      const unreadCount = msgs.filter((m) => m.sender_id !== uid && !m.read).length;

      return {
        id: row.id,
        listingId: row.listing_id,
        participantIds: [row.buyer_id, row.seller_id],
        otherUser: rowToSeller(otherRow),
        messages: msgs.map((m) => ({
          id: m.id,
          senderId: m.sender_id,
          text: m.body,
          createdAt: m.created_at,
        })),
        unreadCount,
        updatedAt: row.updated_at,
      };
    });
  },

  async startOrGet(listing: Listing, actor: AuthUser): Promise<Conversation> {
    const sb = requireClient();
    const { data: existing } = await sb
      .from('conversations')
      .select('*, buyer:profiles!buyer_id(*), seller:profiles!seller_id(*), messages(*)')
      .eq('listing_id', listing.id)
      .eq('buyer_id', actor.id)
      .eq('seller_id', listing.ownerId)
      .maybeSingle();

    if (existing) {
      type MsgRow = { id: string; sender_id: string; body: string; created_at: string };
      const msgs: MsgRow[] = Array.isArray(existing.messages)
        ? [...(existing.messages as MsgRow[])].sort(
            (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
          )
        : [];
      return {
        id: existing.id,
        listingId: existing.listing_id,
        participantIds: [existing.buyer_id, existing.seller_id],
        otherUser: rowToSeller(existing.seller),
        messages: msgs.map((m) => ({
          id: m.id,
          senderId: m.sender_id,
          text: m.body,
          createdAt: m.created_at,
        })),
        unreadCount: 0,
        updatedAt: existing.updated_at,
      };
    }

    const { data: created, error } = await sb
      .from('conversations')
      .insert({
        listing_id: listing.id,
        buyer_id: actor.id,
        seller_id: listing.ownerId,
      })
      .select('*, seller:profiles!seller_id(*)')
      .single();

    if (error || !created) throw new Error(error?.message ?? 'Failed to start conversation');

    return {
      id: created.id,
      listingId: created.listing_id,
      participantIds: [created.buyer_id, created.seller_id],
      otherUser: rowToSeller(created.seller),
      messages: [],
      unreadCount: 0,
      updatedAt: created.updated_at,
    };
  },

  async sendMessage(
    conversationId: string,
    text: string,
    senderId: string
  ): Promise<Conversation | null> {
    const sb = requireClient();
    const { error } = await sb.from('messages').insert({
      conversation_id: conversationId,
      sender_id: senderId,
      body: text,
    });
    if (error) return null;

    await sb
      .from('conversations')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', conversationId);

    const list = await this.list();
    return list.find((c) => c.id === conversationId) ?? null;
  },

  async markRead(conversationId: string): Promise<void> {
    const sb = requireClient();
    const { data: sessionData } = await sb.auth.getSession();
    const uid = sessionData.session?.user.id;
    if (!uid) return;
    await sb
      .from('messages')
      .update({ read: true })
      .eq('conversation_id', conversationId)
      .neq('sender_id', uid)
      .eq('read', false);
  },
};

// ----------------------------------------------------------------------------
// Notifications API
// ----------------------------------------------------------------------------

export const supabaseNotificationsApi = {
  async listAll(): Promise<AppNotification[]> {
    const sb = requireClient();
    const { data: sessionData } = await sb.auth.getSession();
    if (!sessionData.session) return [];
    const { data, error } = await sb
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false });
    if (error || !data) return [];
    return data.map(mapNotificationRow);
  },

  async push(
    input: Omit<AppNotification, 'id' | 'read' | 'createdAt'>
  ): Promise<AppNotification> {
    const sb = requireClient();
    const { data, error } = await sb
      .from('notifications')
      .insert({
        user_id: input.userId,
        title_ar: input.titleAr,
        title_fr: input.titleFr,
        body_ar: input.bodyAr,
        body_fr: input.bodyFr,
        type: input.type,
      })
      .select('*')
      .single();
    if (error || !data) {
      return {
        ...input,
        id: `ntf-${Date.now()}`,
        read: false,
        createdAt: new Date().toISOString(),
      };
    }
    return mapNotificationRow(data);
  },

  async markAllRead(userId: string): Promise<void> {
    const sb = requireClient();
    await sb
      .from('notifications')
      .update({ read: true })
      .eq('user_id', userId)
      .eq('read', false);
  },
};

// ----------------------------------------------------------------------------
// Admin API
// ----------------------------------------------------------------------------

export const supabaseAdminApi = {
  async listUsers(): Promise<AuthUser[]> {
    const sb = requireClient();
    const { data, error } = await sb
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });
    if (error || !data) return [];
    return data.map(mapProfileRow);
  },

  async updateUser(id: string, patch: Partial<AuthUser>): Promise<AuthUser | null> {
    const sb = requireClient();
    const dbPatch: Record<string, unknown> = {};
    if (patch.role !== undefined) dbPatch.role = patch.role;
    if (patch.accountStatus !== undefined) dbPatch.account_status = patch.accountStatus;
    if (patch.verificationStatus !== undefined) dbPatch.verification_status = patch.verificationStatus;
    if (patch.verifiedId !== undefined) dbPatch.verified_id = patch.verifiedId;
    if (patch.trustScore !== undefined) dbPatch.trust_score = patch.trustScore;

    const { data, error } = await sb
      .from('profiles')
      .update(dbPatch)
      .eq('id', id)
      .select('*')
      .single();
    if (error || !data) return null;
    return mapProfileRow(data);
  },

  async listReports(): Promise<ListingReport[]> {
    const sb = requireClient();
    const { data: sessionData } = await sb.auth.getSession();
    if (!sessionData.session) return [];
    const { data, error } = await sb
      .from('reports')
      .select('*, reporter:profiles!reporter_id(name_ar, name_fr)')
      .order('created_at', { ascending: false });
    if (error || !data) return [];
    return data.map(mapReportRow);
  },

  async createReport(input: {
    listingId: string;
    reporter: AuthUser;
    reason: ReportReason;
    details: string;
  }): Promise<ListingReport> {
    const sb = requireClient();
    const { data, error } = await sb
      .from('reports')
      .insert({
        listing_id: input.listingId,
        reporter_id: input.reporter.id,
        reason: input.reason,
        details: input.details.trim(),
        status: 'open',
      })
      .select('*, reporter:profiles!reporter_id(name_ar, name_fr)')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to submit report');

    await sb.rpc('notify_admins', {
      p_title_ar: 'بلاغ جديد عن إعلان',
      p_title_fr: 'Nouveau signalement d’annonce',
      p_body_ar: `قام ${input.reporter.nameAr} بالإبلاغ عن إعلان للمراجعة.`,
      p_body_fr: `${input.reporter.nameFr} a signalé une annonce à examiner.`,
      p_type: 'moderation',
    });

    return mapReportRow(data);
  },

  async updateReport(id: string, patch: Partial<ListingReport>): Promise<ListingReport | null> {
    const sb = requireClient();
    const dbPatch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (patch.status !== undefined) dbPatch.status = patch.status;
    if (patch.adminNote !== undefined) dbPatch.admin_note = patch.adminNote;

    const { data, error } = await sb
      .from('reports')
      .update(dbPatch)
      .eq('id', id)
      .select('*, reporter:profiles!reporter_id(name_ar, name_fr)')
      .single();
    if (error || !data) return null;
    return mapReportRow(data);
  },

  async listAuditLogs(): Promise<AuditLogEntry[]> {
    const sb = requireClient();
    const { data: sessionData } = await sb.auth.getSession();
    if (!sessionData.session) return [];
    const { data, error } = await sb
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error || !data) return [];
    return data.map(mapAuditLogRow);
  },

  async addAuditLog(input: {
    actor: AuthUser;
    actionAr: string;
    actionFr: string;
    targetLabel: string;
    severity: AuditLogEntry['severity'];
  }): Promise<AuditLogEntry> {
    const sb = requireClient();
    const { data, error } = await sb
      .from('audit_logs')
      .insert({
        actor_id: input.actor.id,
        actor_name_ar: input.actor.nameAr,
        actor_name_fr: input.actor.nameFr,
        action_ar: input.actionAr,
        action_fr: input.actionFr,
        target_label: input.targetLabel,
        severity: input.severity,
      })
      .select('*')
      .single();
    if (error || !data) {
      return {
        id: `log-${Date.now()}`,
        actorId: input.actor.id,
        actorNameAr: input.actor.nameAr,
        actorNameFr: input.actor.nameFr,
        actionAr: input.actionAr,
        actionFr: input.actionFr,
        targetLabel: input.targetLabel,
        severity: input.severity,
        createdAt: new Date().toISOString(),
      };
    }
    return mapAuditLogRow(data);
  },

  async getSettings(): Promise<PlatformSettings> {
    const sb = requireClient();
    const { data, error } = await sb
      .from('platform_settings')
      .select('*')
      .eq('key', 'platform')
      .maybeSingle();
    if (error || !data) return DEFAULT_PLATFORM_SETTINGS;
    return mapSettingsRow(data);
  },

  async updateSettings(patch: Partial<PlatformSettings>): Promise<PlatformSettings> {
    const sb = requireClient();
    const dbPatch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (patch.requireListingApproval !== undefined)
      dbPatch.require_listing_approval = patch.requireListingApproval;
    if (patch.allowRegistrations !== undefined)
      dbPatch.allow_registrations = patch.allowRegistrations;
    if (patch.announcementActive !== undefined)
      dbPatch.announcement_active = patch.announcementActive;
    if (patch.announcementAr !== undefined) dbPatch.announcement_ar = patch.announcementAr;
    if (patch.announcementFr !== undefined) dbPatch.announcement_fr = patch.announcementFr;
    if (patch.supportPhone !== undefined) dbPatch.support_phone = patch.supportPhone;

    const { data, error } = await sb
      .from('platform_settings')
      .upsert({ key: 'platform', ...dbPatch })
      .select('*')
      .single();
    if (error || !data) return DEFAULT_PLATFORM_SETTINGS;
    return mapSettingsRow(data);
  },

  async resetDemoDatabase(): Promise<void> {
    // Intentionally disabled in production Supabase mode to protect real data.
  },
};

// ----------------------------------------------------------------------------
// Realtime Subscriptions Helper
// ----------------------------------------------------------------------------

export function subscribeToSupabaseRealtime(
  userId: string,
  callbacks: {
    onMessage?: () => void;
    onNotification?: () => void;
    onOffer?: () => void;
  }
): () => void {
  const sb = supabase;
  if (!sb) return () => {};

  const channel = sb
    .channel(`badaldz-live-${userId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages' },
      () => callbacks.onMessage?.()
    )
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`,
      },
      () => callbacks.onNotification?.()
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'exchange_offers' },
      () => callbacks.onOffer?.()
    )
    .subscribe();

  return () => {
    void sb.removeChannel(channel);
  };
}
