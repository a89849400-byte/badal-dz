import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  Conversation,
  CreateListingInput,
  ExchangeOffer,
  ExchangeStatus,
  Listing,
  ListingStatus,
  UserProfile,
} from '../types/marketplace';
import { CURRENT_USER } from '../data/seedData';
import { chatApi, exchangesApi, listingsApi, profileApi } from '../services/api';
import { useLanguage } from './LanguageContext';

export interface ToastItem {
  id: string;
  message: string;
  tone: 'emerald' | 'amber' | 'slate';
}

interface MarketplaceContextValue {
  user: UserProfile;
  listings: Listing[];
  favorites: string[];
  offers: ExchangeOffer[];
  conversations: Conversation[];
  loading: boolean;
  totalUnread: number;

  // Modals & Drawers
  selectedListing: Listing | null;
  openListing: (listing: Listing | null) => void;
  openListingById: (id: string) => void;

  exchangeTarget: Listing | null;
  openExchangeModal: (listing: Listing | null) => void;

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

  // Actions
  toggleFavorite: (listingId: string) => Promise<void>;
  createListing: (input: CreateListingInput) => Promise<Listing>;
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
  const [user, setUser] = useState<UserProfile>(CURRENT_USER);
  const [listings, setListings] = useState<Listing[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [offers, setOffers] = useState<ExchangeOffer[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [exchangeTarget, setExchangeTarget] = useState<Listing | null>(null);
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

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [u, l, f, o, c] = await Promise.all([
          profileApi.getCurrentUser(),
          listingsApi.list(),
          profileApi.getFavorites(),
          exchangesApi.list(),
          chatApi.list(),
        ]);
        if (!active) return;
        setUser(u);
        setListings(l);
        setFavorites(f);
        setOffers(o);
        setConversations(c);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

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

  const openExchangeModal = useCallback((listing: Listing | null) => {
    setExchangeTarget(listing);
  }, []);

  const openCreateWizard = useCallback(() => {
    setEditingListing(null);
    setWizardOpen(true);
  }, []);

  const openEditWizard = useCallback((listing: Listing) => {
    setSelectedListing(null);
    setEditingListing(listing);
    setWizardOpen(true);
  }, []);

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
      setChatOpen(true);
      if (convId !== undefined) {
        setActiveConversationId(convId);
      }
    },
    [setActiveConversationId]
  );

  const closeChatDrawer = useCallback(() => {
    setChatOpen(false);
  }, []);

  const startChatForListing = useCallback(
    async (listing: Listing) => {
      const conv = await chatApi.startOrGet(listing);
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
    []
  );

  const toggleFavorite = useCallback(async (listingId: string) => {
    const next = await profileApi.toggleFavorite(listingId);
    setFavorites(next);
  }, []);

  const createListing = useCallback(
    async (input: CreateListingInput) => {
      const created = await listingsApi.create(input);
      setListings((prev) => [created, ...prev]);
      showToast(t.wizardPublishedToast, 'emerald');
      return created;
    },
    [showToast, t.wizardPublishedToast]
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
      await listingsApi.remove(id);
      setListings((prev) => prev.filter((item) => item.id !== id));
      setSelectedListing((prev) => (prev?.id === id ? null : prev));
      showToast(t.dashDeletedToast, 'amber');
    },
    [showToast, t.dashDeletedToast]
  );

  const createExchangeOffer = useCallback(
    async (params: {
      targetListing: Listing;
      offeredListing: Listing;
      cashDifferenceDzd: number;
      note: string;
    }) => {
      const created = await exchangesApi.create(params);
      setOffers((prev) => [created, ...prev]);
      showToast(t.swapSuccess, 'emerald');
    },
    [showToast, t.swapSuccess]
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
      const trimmed = text.trim();
      if (!trimmed) return;
      const updated = await chatApi.sendMessage(conversationId, trimmed, user.id);
      if (!updated) return;
      setConversations((prev) =>
        prev
          .map((c) => (c.id === conversationId ? updated : c))
          .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      );

      // Realistic simulated seller response for interactive demo feel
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
      }, 1150);
    },
    [lang, user.id]
  );

  const totalUnread = useMemo(
    () => conversations.reduce((sum, c) => sum + c.unreadCount, 0),
    [conversations]
  );

  const value = useMemo<MarketplaceContextValue>(
    () => ({
      user,
      listings,
      favorites,
      offers,
      conversations,
      loading,
      totalUnread,
      selectedListing,
      openListing,
      openListingById,
      exchangeTarget,
      openExchangeModal,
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
      toasts,
      showToast,
      dismissToast,
    }),
    [
      user,
      listings,
      favorites,
      offers,
      conversations,
      loading,
      totalUnread,
      selectedListing,
      openListing,
      openListingById,
      exchangeTarget,
      openExchangeModal,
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
