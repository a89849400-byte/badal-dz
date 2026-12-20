import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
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
  ModerationStatus,
  PlatformSettings,
  ReportReason,
  ReportStatus,
} from '../types/marketplace';
import { DEFAULT_PLATFORM_SETTINGS } from '../data/seedData';
import {
  ACTIVE_BACKEND,
  adminApi,
  chatApi,
  exchangesApi,
  listingsApi,
  notificationsApi,
  profileApi,
  subscribeToRealtimeUpdates,
} from '../services/api';
import { useLanguage } from './LanguageContext';
import { useAuth } from './AuthContext';

export interface ToastItem {
  id: string;
  message: string;
  tone: 'emerald' | 'amber' | 'slate';
}

interface MarketplaceContextValue {
  listings: Listing[];
  favorites: string[];
  offers: ExchangeOffer[];
  conversations: Conversation[];
  notifications: AppNotification[];
  myNotifications: AppNotification[];
  unreadNotifications: number;
  allUsers: AuthUser[];
  reports: ListingReport[];
  auditLogs: AuditLogEntry[];
  platformSettings: PlatformSettings;
  loading: boolean;
  totalUnread: number;

  // Modals & Drawers
  selectedListing: Listing | null;
  openListing: (listing: Listing | null) => void;
  openListingById: (id: string) => void;

  exchangeTarget: Listing | null;
  openExchangeModal: (listing: Listing | null) => void;

  reportTarget: Listing | null;
  openReportModal: (listing: Listing | null) => void;

  wizardOpen: boolean;
  editingListing: Listing | null;
  openCreateWizard: () => void;
  openEditWizard: (listing: Listing) => void;
  closeWizard: () => void;

  chatOpen: boolean;
  activeConversationId: string | null;
  typingConvId: string | null;
  openChatDrawer: (convId?: string | null) => void;
  closeChatDrawer: () => void;
  setActiveConversationId: (convId: string | null) => void;
  startChatForListing: (listing: Listing) => Promise<void>;

  // User Actions
  toggleFavorite: (listingId: string) => Promise<void>;
  createListing: (input: CreateListingInput) => Promise<Listing | null>;
  updateListing: (id: string, patch: Partial<Listing>) => Promise<void>;
  updateListingStatus: (id: string, status: ListingStatus) => Promise<void>;
  deleteListing: (id: string) => Promise<void>;
  createExchangeOffer: (params: {
    targetListing: Listing;
    offeredListing: Listing;
    cashDifferenceDzd: number;
    note: string;
  }) => Promise<void>;
  updateOfferStatus: (
    id: string,
    status: ExchangeStatus,
    extra?: { cashDifferenceDzd?: number; note?: string }
  ) => Promise<void>;
  sendChatMessage: (conversationId: string, text: string) => Promise<void>;
  submitListingReport: (listingId: string, reason: ReportReason, details: string) => Promise<void>;
  markNotificationsRead: () => Promise<void>;
  reloadAll: () => Promise<void>;

  // Admin Actions
  moderateListing: (
    id: string,
    moderationStatus: ModerationStatus,
    note?: string
  ) => Promise<void>;
  toggleFeaturedListing: (id: string) => Promise<void>;
  adminUpdateUser: (id: string, patch: Partial<AuthUser>, actionLabel?: { ar: string; fr: string }) => Promise<void>;
  adminUpdateReport: (id: string, status: ReportStatus, adminNote?: string) => Promise<void>;
  updatePlatformSettings: (patch: Partial<PlatformSettings>) => Promise<void>;
  resetDemoData: () => Promise<void>;

  // Toasts
  toasts: ToastItem[];
  showToast: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
}

const MarketplaceContext = createContext<MarketplaceContextValue | null>(null);

const SIMULATED_REPLIES_AR = [
  'مرحباً! نعم المنتج لا يزال متاحاً، يمكنك معاينته في أي وقت يناسبك.',
  'أهلاً بك، السعر قابل للنقاش المعقول عند اللقاء المباشر.',
  'بالطبع، يمكننا الاتفاق على مكان عام مناسب للطرفين للفحص.',
  'شكراً لتواصلك، إن كنت تقترح تبادلاً أرسل لي تفاصيل منتجك عبر زر التبادل.',
];

const SIMULATED_REPLIES_FR = [
  'Bonjour ! Oui l’article est toujours disponible pour une remise en main propre.',
  'Merci pour votre message, le prix reste légèrement négociable après inspection.',
  'Avec plaisir, on peut se retrouver dans un lieu public qui vous arrange.',
  'Intéressant ! N’hésitez pas à envoyer votre proposition via le bouton d’échange.',
];

export function MarketplaceProvider({ children }: { children: React.ReactNode }) {
  const { lang, t } = useLanguage();
  const { currentUser, requireAuth, refreshCurrentUser } = useAuth();

  const [listings, setListings] = useState<Listing[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [offers, setOffers] = useState<ExchangeOffer[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [allUsers, setAllUsers] = useState<AuthUser[]>([]);
  const [reports, setReports] = useState<ListingReport[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>(
    DEFAULT_PLATFORM_SETTINGS
  );
  const [loading, setLoading] = useState(true);

  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [exchangeTarget, setExchangeTarget] = useState<Listing | null>(null);
  const [reportTarget, setReportTarget] = useState<Listing | null>(null);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [editingListing, setEditingListing] = useState<Listing | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [activeConversationId, setActiveConversationIdState] = useState<string | null>(null);
  const [typingConvId, setTypingConvId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback((message: string, tone: ToastItem['tone'] = 'emerald') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3400);
  }, []);

  const reloadAll = useCallback(async () => {
    const [l, o, c, n, u, r, a, s] = await Promise.all([
      listingsApi.list(),
      exchangesApi.list(),
      chatApi.list(),
      notificationsApi.listAll(),
      adminApi.listUsers(),
      adminApi.listReports(),
      adminApi.listAuditLogs(),
      adminApi.getSettings(),
    ]);
    setListings(l);
    setOffers(o);
    setConversations(c);
    setNotifications(n);
    setAllUsers(u);
    setReports(r);
    setAuditLogs(a);
    setPlatformSettings(s);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await reloadAll();
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [reloadAll]);

  // Reload per-user favorites, RLS-scoped tables, and attach Supabase Realtime listener
  useEffect(() => {
    let active = true;
    (async () => {
      if (!currentUser) {
        if (active) setFavorites([]);
        if (ACTIVE_BACKEND === 'supabase') {
          await reloadAll();
        }
        return;
      }
      const f = await profileApi.getFavorites(currentUser.id);
      if (active) setFavorites(f);
      if (ACTIVE_BACKEND === 'supabase') {
        await reloadAll();
      }
    })();

    if (!currentUser || ACTIVE_BACKEND !== 'supabase') {
      return () => {
        active = false;
      };
    }

    const unsubscribe = subscribeToRealtimeUpdates(currentUser.id, {
      onMessage: () => {
        void chatApi.list().then((c) => {
          if (active) setConversations(c);
        });
      },
      onNotification: () => {
        void notificationsApi.listAll().then((n) => {
          if (active) setNotifications(n);
        });
      },
      onOffer: () => {
        void exchangesApi.list().then((o) => {
          if (active) setOffers(o);
        });
      },
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [currentUser, reloadAll]);

  const openListing = useCallback((listing: Listing | null) => {
    setSelectedListing(listing);
    if (listing) {
      void listingsApi.incrementViews(listing.id);
      setListings((prev) =>
        prev.map((item) => (item.id === listing.id ? { ...item, views: item.views + 1 } : item))
      );
    }
  }, []);

  const openListingById = useCallback(
    (id: string) => {
      const found = listings.find((item) => item.id === id);
      if (found) openListing(found);
    },
    [listings, openListing]
  );

  const openExchangeModal = useCallback(
    (listing: Listing | null) => {
      if (!listing) {
        setExchangeTarget(null);
        return;
      }
      requireAuth(() => setExchangeTarget(listing));
    },
    [requireAuth]
  );

  const openReportModal = useCallback(
    (listing: Listing | null) => {
      if (!listing) {
        setReportTarget(null);
        return;
      }
      requireAuth(() => setReportTarget(listing));
    },
    [requireAuth]
  );

  const openCreateWizard = useCallback(() => {
    requireAuth(() => {
      setEditingListing(null);
      setWizardOpen(true);
    });
  }, [requireAuth]);

  const openEditWizard = useCallback(
    (listing: Listing) => {
      requireAuth(() => {
        setSelectedListing(null);
        setEditingListing(listing);
        setWizardOpen(true);
      });
    },
    [requireAuth]
  );

  const closeWizard = useCallback(() => {
    setWizardOpen(false);
    setEditingListing(null);
  }, []);

  const setActiveConversationId = useCallback((convId: string | null) => {
    setActiveConversationIdState(convId);
    if (convId) {
      void chatApi.markRead(convId);
      setConversations((prev) =>
        prev.map((c) => (c.id === convId ? { ...c, unreadCount: 0 } : c))
      );
    }
  }, []);

  const openChatDrawer = useCallback(
    (convId?: string | null) => {
      requireAuth(() => {
        setChatOpen(true);
        if (convId !== undefined) {
          setActiveConversationId(convId);
        }
      });
    },
    [requireAuth, setActiveConversationId]
  );

  const closeChatDrawer = useCallback(() => {
    setChatOpen(false);
  }, []);

  const startChatForListing = useCallback(
    async (listing: Listing) => {
      if (!currentUser) {
        requireAuth(() => {
          void startChatForListing(listing);
        });
        return;
      }
      const conv = await chatApi.startOrGet(listing, currentUser);
      setConversations((prev) => {
        const exists = prev.some((c) => c.id === conv.id);
        return exists
          ? prev.map((c) => (c.id === conv.id ? conv : c))
          : [conv, ...prev];
      });
      setSelectedListing(null);
      setActiveConversationIdState(conv.id);
      setChatOpen(true);
    },
    [currentUser, requireAuth]
  );

  const toggleFavorite = useCallback(
    async (listingId: string) => {
      if (!currentUser) {
        requireAuth(() => {
          void profileApi.toggleFavorite(listingId, undefined);
        });
        return;
      }
      const next = await profileApi.toggleFavorite(listingId, currentUser.id);
      setFavorites(next);
    },
    [currentUser, requireAuth]
  );

  const createListing = useCallback(
    async (input: CreateListingInput) => {
      if (!currentUser) return null;
      const created = await listingsApi.create(input, currentUser);
      setListings((prev) => [created, ...prev]);
      const refreshedNotifs = await notificationsApi.listAll();
      setNotifications(refreshedNotifs);
      showToast(
        created.moderationStatus === 'pending'
          ? t.dashModerationPending
          : t.wizardPublishedToast,
        created.moderationStatus === 'pending' ? 'amber' : 'emerald'
      );
      return created;
    },
    [currentUser, showToast, t.dashModerationPending, t.wizardPublishedToast]
  );

  const updateListing = useCallback(
    async (id: string, patch: Partial<Listing>) => {
      const updated = await listingsApi.update(id, patch);
      if (updated) {
        setListings((prev) => prev.map((item) => (item.id === id ? updated : item)));
        setSelectedListing((prev) => (prev?.id === id ? updated : prev));
        showToast(t.wizardUpdatedToast, 'emerald');
      }
    },
    [showToast, t.wizardUpdatedToast]
  );

  const updateListingStatus = useCallback(
    async (id: string, status: ListingStatus) => {
      const updated = await listingsApi.updateStatus(id, status);
      if (updated) {
        setListings((prev) => prev.map((item) => (item.id === id ? updated : item)));
        showToast(t.dashStatusToast, 'slate');
      }
    },
    [showToast, t.dashStatusToast]
  );

  const deleteListing = useCallback(
    async (id: string) => {
      const target = listings.find((l) => l.id === id);
      await listingsApi.remove(id);
      setListings((prev) => prev.filter((item) => item.id !== id));
      setSelectedListing((prev) => (prev?.id === id ? null : prev));
      if (currentUser?.role === 'admin' && target) {
        const log = await adminApi.addAuditLog({
          actor: currentUser,
          actionAr: 'حذف إعلان',
          actionFr: 'Annonce supprimée',
          targetLabel: target.titleFr,
          severity: 'warning',
        });
        setAuditLogs((prev) => [log, ...prev]);
      }
      showToast(t.dashDeletedToast, 'amber');
    },
    [currentUser, listings, showToast, t.dashDeletedToast]
  );

  const createExchangeOffer = useCallback(
    async (params: {
      targetListing: Listing;
      offeredListing: Listing;
      cashDifferenceDzd: number;
      note: string;
    }) => {
      if (!currentUser) return;
      const created = await exchangesApi.create({ ...params, actor: currentUser });
      setOffers((prev) => [created, ...prev]);
      setNotifications(await notificationsApi.listAll());
      showToast(t.swapSuccess, 'emerald');
    },
    [currentUser, showToast, t.swapSuccess]
  );

  const updateOfferStatus = useCallback(
    async (
      id: string,
      status: ExchangeStatus,
      extra?: { cashDifferenceDzd?: number; note?: string }
    ) => {
      const updated = await exchangesApi.updateStatus(id, status, extra);
      if (updated) {
        setOffers((prev) => prev.map((o) => (o.id === id ? updated : o)));
        showToast(t.dashStatusToast, 'emerald');
      }
    },
    [showToast, t.dashStatusToast]
  );

  const sendChatMessage = useCallback(
    async (conversationId: string, text: string) => {
      if (!currentUser) return;
      const trimmed = text.trim();
      if (!trimmed) return;
      const updated = await chatApi.sendMessage(conversationId, trimmed, currentUser.id);
      if (!updated) return;
      setConversations((prev) =>
        prev
          .map((c) => (c.id === conversationId ? updated : c))
          .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      );

      if (ACTIVE_BACKEND === 'supabase') return;

      setTypingConvId(conversationId);
      window.setTimeout(async () => {
        const pool = lang === 'ar' ? SIMULATED_REPLIES_AR : SIMULATED_REPLIES_FR;
        const replyText = pool[Math.floor(Math.random() * pool.length)];
        const afterReply = await chatApi.sendMessage(
          conversationId,
          replyText,
          updated.otherUser.id
        );
        setTypingConvId((curr) => (curr === conversationId ? null : curr));
        if (afterReply) {
          setConversations((prev) =>
            prev
              .map((c) => (c.id === conversationId ? afterReply : c))
              .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
          );
        }
      }, 1100);
    },
    [lang, currentUser]
  );

  const submitListingReport = useCallback(
    async (listingId: string, reason: ReportReason, details: string) => {
      if (!currentUser) return;
      const created = await adminApi.createReport({
        listingId,
        reporter: currentUser,
        reason,
        details,
      });
      setReports((prev) => [created, ...prev]);
      setNotifications(await notificationsApi.listAll());
      showToast(t.reportSubmittedToast, 'amber');
    },
    [currentUser, showToast, t.reportSubmittedToast]
  );

  const markNotificationsRead = useCallback(async () => {
    if (!currentUser) return;
    await notificationsApi.markAllRead(currentUser.id);
    setNotifications((prev) =>
      prev.map((n) => (n.userId === currentUser.id ? { ...n, read: true } : n))
    );
  }, [currentUser]);

  // Admin actions
  const moderateListing = useCallback(
    async (id: string, moderationStatus: ModerationStatus, note?: string) => {
      const target = listings.find((l) => l.id === id);
      const updated = await listingsApi.update(id, {
        moderationStatus,
        moderationNote: note,
      });
      if (!updated) return;
      setListings((prev) => prev.map((item) => (item.id === id ? updated : item)));

      if (currentUser) {
        const log = await adminApi.addAuditLog({
          actor: currentUser,
          actionAr:
            moderationStatus === 'approved'
              ? 'قبول ونشر إعلان'
              : moderationStatus === 'rejected'
              ? 'رفض إعلان'
              : 'إعادة إعلان للمراجعة',
          actionFr:
            moderationStatus === 'approved'
              ? 'Annonce approuvée'
              : moderationStatus === 'rejected'
              ? 'Annonce refusée'
              : 'Annonce mise en révision',
          targetLabel: target?.titleFr ?? id,
          severity: moderationStatus === 'approved' ? 'success' : 'warning',
        });
        setAuditLogs((prev) => [log, ...prev]);
      }

      if (target) {
        const ntf = await notificationsApi.push({
          userId: target.ownerId,
          titleAr: moderationStatus === 'approved' ? 'تمت الموافقة على إعلانك' : 'تم رفض إعلانك',
          titleFr: moderationStatus === 'approved' ? 'Annonce approuvée' : 'Annonce refusée',
          bodyAr:
            moderationStatus === 'approved'
              ? `إعلان "${target.titleAr}" أصبح مرئياً لجميع المستخدمين.`
              : `تم رفض "${target.titleAr}". ${note ?? ''}`,
          bodyFr:
            moderationStatus === 'approved'
              ? `Votre annonce "${target.titleFr}" est maintenant publiée.`
              : `Annonce "${target.titleFr}" refusée. ${note ?? ''}`,
          type: 'moderation',
        });
        setNotifications((prev) => [ntf, ...prev]);
      }

      showToast(t.dashStatusToast, moderationStatus === 'approved' ? 'emerald' : 'amber');
    },
    [currentUser, listings, showToast, t.dashStatusToast]
  );

  const toggleFeaturedListing = useCallback(
    async (id: string) => {
      const target = listings.find((l) => l.id === id);
      if (!target) return;
      const updated = await listingsApi.update(id, { featured: !target.featured });
      if (!updated) return;
      setListings((prev) => prev.map((item) => (item.id === id ? updated : item)));
      if (currentUser) {
        const log = await adminApi.addAuditLog({
          actor: currentUser,
          actionAr: updated.featured ? 'تمييز إعلان في الرئيسية' : 'إلغاء تمييز إعلان',
          actionFr: updated.featured ? 'Annonce mise à la une' : 'Retirée de la une',
          targetLabel: target.titleFr,
          severity: 'info',
        });
        setAuditLogs((prev) => [log, ...prev]);
      }
      showToast(t.dashStatusToast, 'emerald');
    },
    [currentUser, listings, showToast, t.dashStatusToast]
  );

  const adminUpdateUser = useCallback(
    async (id: string, patch: Partial<AuthUser>, actionLabel?: { ar: string; fr: string }) => {
      const updated = await adminApi.updateUser(id, patch);
      if (!updated) return;
      setAllUsers((prev) => prev.map((u) => (u.id === id ? updated : u)));
      if (currentUser?.id === id) {
        await refreshCurrentUser();
      }
      if (currentUser && actionLabel) {
        const log = await adminApi.addAuditLog({
          actor: currentUser,
          actionAr: actionLabel.ar,
          actionFr: actionLabel.fr,
          targetLabel: updated.email,
          severity: patch.accountStatus === 'suspended' ? 'warning' : 'success',
        });
        setAuditLogs((prev) => [log, ...prev]);
      }
      if (patch.verificationStatus === 'verified') {
        const ntf = await notificationsApi.push({
          userId: id,
          titleAr: 'تم توثيق هويتك بنجاح',
          titleFr: 'Identité vérifiée avec succès',
          bodyAr: 'تم اعتماد طلب توثيق الهوية وإضافة شارة الثقة لحسابك.',
          bodyFr: 'Votre identité KYC a été validée par l’administration.',
          type: 'verification',
        });
        setNotifications((prev) => [ntf, ...prev]);
      }
      showToast(t.dashStatusToast, 'emerald');
    },
    [currentUser, refreshCurrentUser, showToast, t.dashStatusToast]
  );

  const adminUpdateReport = useCallback(
    async (id: string, status: ReportStatus, adminNote?: string) => {
      const updated = await adminApi.updateReport(id, { status, adminNote });
      if (!updated) return;
      setReports((prev) => prev.map((r) => (r.id === id ? updated : r)));
      if (currentUser) {
        const log = await adminApi.addAuditLog({
          actor: currentUser,
          actionAr: status === 'resolved' ? 'حل بلاغ مستخدم' : 'تحديث حالة بلاغ',
          actionFr: status === 'resolved' ? 'Signalement résolu' : 'Signalement mis à jour',
          targetLabel: updated.listingId,
          severity: 'info',
        });
        setAuditLogs((prev) => [log, ...prev]);
      }
      showToast(t.dashStatusToast, 'emerald');
    },
    [currentUser, showToast, t.dashStatusToast]
  );

  const updatePlatformSettings = useCallback(
    async (patch: Partial<PlatformSettings>) => {
      const next = await adminApi.updateSettings(patch);
      setPlatformSettings(next);
      if (currentUser) {
        const log = await adminApi.addAuditLog({
          actor: currentUser,
          actionAr: 'تحديث إعدادات المنصة',
          actionFr: 'Paramètres plateforme mis à jour',
          targetLabel: 'PlatformSettings',
          severity: 'info',
        });
        setAuditLogs((prev) => [log, ...prev]);
      }
      showToast(t.adminSettingsSaved, 'emerald');
    },
    [currentUser, showToast, t.adminSettingsSaved]
  );

  const resetDemoData = useCallback(async () => {
    await adminApi.resetDemoDatabase();
    await reloadAll();
    await refreshCurrentUser();
    showToast(t.adminResetDone, 'emerald');
  }, [reloadAll, refreshCurrentUser, showToast, t.adminResetDone]);

  const myNotifications = useMemo(
    () => (currentUser ? notifications.filter((n) => n.userId === currentUser.id) : []),
    [notifications, currentUser]
  );

  const unreadNotifications = useMemo(
    () => myNotifications.filter((n) => !n.read).length,
    [myNotifications]
  );

  const totalUnread = useMemo(
    () => (currentUser ? conversations.reduce((sum, c) => sum + c.unreadCount, 0) : 0),
    [conversations, currentUser]
  );

  const value = useMemo<MarketplaceContextValue>(
    () => ({
      listings,
      favorites,
      offers,
      conversations,
      notifications,
      myNotifications,
      unreadNotifications,
      allUsers,
      reports,
      auditLogs,
      platformSettings,
      loading,
      totalUnread,
      selectedListing,
      openListing,
      openListingById,
      exchangeTarget,
      openExchangeModal,
      reportTarget,
      openReportModal,
      wizardOpen,
      editingListing,
      openCreateWizard,
      openEditWizard,
      closeWizard,
      chatOpen,
      activeConversationId,
      typingConvId,
      openChatDrawer,
      closeChatDrawer,
      setActiveConversationId,
      startChatForListing,
      toggleFavorite,
      createListing,
      updateListing,
      updateListingStatus,
      deleteListing,
      createExchangeOffer,
      updateOfferStatus,
      sendChatMessage,
      submitListingReport,
      markNotificationsRead,
      reloadAll,
      moderateListing,
      toggleFeaturedListing,
      adminUpdateUser,
      adminUpdateReport,
      updatePlatformSettings,
      resetDemoData,
      toasts,
      showToast,
      dismissToast,
    }),
    [
      listings,
      favorites,
      offers,
      conversations,
      notifications,
      myNotifications,
      unreadNotifications,
      allUsers,
      reports,
      auditLogs,
      platformSettings,
      loading,
      totalUnread,
      selectedListing,
      openListing,
      openListingById,
      exchangeTarget,
      openExchangeModal,
      reportTarget,
      openReportModal,
      wizardOpen,
      editingListing,
      openCreateWizard,
      openEditWizard,
      closeWizard,
      chatOpen,
      activeConversationId,
      typingConvId,
      openChatDrawer,
      closeChatDrawer,
      setActiveConversationId,
      startChatForListing,
      toggleFavorite,
      createListing,
      updateListing,
      updateListingStatus,
      deleteListing,
      createExchangeOffer,
      updateOfferStatus,
      sendChatMessage,
      submitListingReport,
      markNotificationsRead,
      reloadAll,
      moderateListing,
      toggleFeaturedListing,
      adminUpdateUser,
      adminUpdateReport,
      updatePlatformSettings,
      resetDemoData,
      toasts,
      showToast,
      dismissToast,
    ]
  );

  return (
    <MarketplaceContext.Provider value={value}>{children}</MarketplaceContext.Provider>
  );
}

export function useMarketplace(): MarketplaceContextValue {
  const ctx = useContext(MarketplaceContext);
  if (!ctx) throw new Error('useMarketplace must be used within MarketplaceProvider');
  return ctx;
}
