import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, MessageCircle, Send, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';
import { formatRelativeTime } from '../i18n/translations';

export function ChatDrawer() {
  const { t, lang, isRtl, pick } = useLanguage();
  const { currentUser } = useAuth();
  const {
    listings,
    conversations,
    chatOpen,
    activeConversationId,
    typingConvId,
    closeChatDrawer,
    setActiveConversationId,
    sendChatMessage,
  } = useMarketplace();

  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  const activeConv = conversations.find((c) => c.id === activeConversationId) ?? null;
  const activeListing = activeConv
    ? listings.find((l) => l.id === activeConv.listingId)
    : undefined;

  useEffect(() => {
    if (!chatOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeChatDrawer();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [chatOpen, closeChatDrawer]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConv?.messages.length, typingConvId]);

  const handleSend = async (textToSend?: string) => {
    const content = (textToSend ?? draft).trim();
    if (!activeConv || !content) return;
    if (!textToSend) setDraft('');
    await sendChatMessage(activeConv.id, content);
  };

  return (
    <AnimatePresence>
      {chatOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.chatTitle}
          className="fixed inset-0 z-50 flex justify-end"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeChatDrawer}
            className="absolute inset-0 bg-slate-950/40 dark:bg-black/60 backdrop-blur-sm overscroll-contain-strict"
          />

          {/* Slide-over Glass Drawer */}
          <motion.aside
            initial={{ x: isRtl ? '-100%' : '100%' }}
            animate={{ x: 0 }}
            exit={{ x: isRtl ? '-100%' : '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            className="liquid-glass-strong relative z-10 flex h-full w-full max-w-md flex-col shadow-2xl border-s border-white/25"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-slate-900/8 dark:border-white/10 px-4 py-3.5">
              <div className="flex min-w-0 items-center gap-2.5">
                {activeConv && (
                  <button
                    type="button"
                    onClick={() => setActiveConversationId(null)}
                    aria-label={t.chatBack}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full liquid-glass-subtle cursor-pointer"
                  >
                    {isRtl ? <ArrowRight className="h-4 w-4" /> : <ArrowLeft className="h-4 w-4" />}
                  </button>
                )}
                {activeConv ? (
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold text-white ${activeConv.otherUser.avatarColor}`}
                    >
                      {activeConv.otherUser.initials}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                        {pick(activeConv.otherUser.nameAr, activeConv.otherUser.nameFr)}
                      </p>
                      {activeListing && (
                        <p className="truncate text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                          {pick(activeListing.titleAr, activeListing.titleFr)}
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
                    <MessageCircle className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                    <span>{t.chatTitle}</span>
                  </h2>
                )}
              </div>
              <button
                type="button"
                onClick={closeChatDrawer}
                aria-label={t.close}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full liquid-glass-subtle text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Body */}
            {!activeConv ? (
              <div className="overscroll-contain-strict flex-1 overflow-y-auto p-3 space-y-2">
                {conversations.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center text-center p-6 space-y-2">
                    <MessageCircle className="h-10 w-10 text-slate-400/60" />
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                      {t.chatEmpty}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {t.chatEmptyDesc}
                    </p>
                  </div>
                ) : (
                  conversations.map((conv) => {
                    const listing = listings.find((l) => l.id === conv.listingId);
                    const lastMsg = conv.messages[conv.messages.length - 1];
                    return (
                      <button
                        key={conv.id}
                        type="button"
                        onClick={() => setActiveConversationId(conv.id)}
                        className="flex w-full items-center gap-3 rounded-2xl bg-white/55 dark:bg-slate-900/45 border border-slate-900/6 dark:border-white/8 p-3 text-start hover:border-emerald-500/40 transition-all cursor-pointer"
                      >
                        <div className="relative shrink-0">
                          <span
                            className={`flex h-11 w-11 items-center justify-center rounded-2xl text-xs font-extrabold text-white ${conv.otherUser.avatarColor}`}
                          >
                            {conv.otherUser.initials}
                          </span>
                          {listing && (
                            <img
                              src={listing.images[0]}
                              alt=""
                              className="absolute -bottom-1 -end-1 h-5 w-5 rounded-md object-cover ring-2 ring-white dark:ring-slate-900"
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                              {pick(conv.otherUser.nameAr, conv.otherUser.nameFr)}
                            </p>
                            <span className="font-num shrink-0 text-[10px] text-slate-500">
                              {formatRelativeTime(conv.updatedAt, lang)}
                            </span>
                          </div>
                          {listing && (
                            <p className="truncate text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                              {pick(listing.titleAr, listing.titleFr)}
                            </p>
                          )}
                          <p className="truncate text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                            {lastMsg ? lastMsg.text : '...'}
                          </p>
                        </div>
                        {conv.unreadCount > 0 && (
                          <span className="font-num flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-amber-500 px-1.5 text-[10px] font-bold text-white">
                            {conv.unreadCount}
                          </span>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            ) : (
              <>
                {/* Linked Product Mini Banner */}
                {activeListing && (
                  <div className="flex items-center gap-2.5 border-b border-slate-900/6 dark:border-white/8 bg-white/35 dark:bg-slate-900/35 px-4 py-2">
                    <img
                      src={activeListing.images[0]}
                      alt=""
                      className="h-10 w-12 rounded-lg object-cover shrink-0"
                    />
                    <p className="truncate text-xs font-bold text-slate-800 dark:text-slate-100 flex-1">
                      {pick(activeListing.titleAr, activeListing.titleFr)}
                    </p>
                  </div>
                )}

                {/* Messages */}
                <div className="overscroll-contain-strict flex-1 overflow-y-auto p-4 space-y-2.5">
                  {activeConv.messages.map((msg) => {
                    const isMine = Boolean(currentUser && msg.senderId === currentUser.id);
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-xs ${
                            isMine
                              ? 'bg-emerald-600 text-white rounded-ee-sm'
                              : 'bg-white/80 dark:bg-slate-800/90 text-slate-900 dark:text-slate-100 rounded-es-sm'
                          }`}
                        >
                          <p>{msg.text}</p>
                          <p
                            className={`font-num mt-1 text-[10px] ${
                              isMine ? 'text-emerald-100/90' : 'text-slate-400'
                            }`}
                          >
                            {formatRelativeTime(msg.createdAt, lang)}
                          </p>
                        </div>
                      </div>
                    );
                  })}

                  {typingConvId === activeConv.id && (
                    <div className="flex justify-start">
                      <span className="rounded-2xl bg-white/75 dark:bg-slate-800/80 px-3.5 py-2 text-xs font-medium text-slate-500 dark:text-slate-300">
                        {t.chatTyping}
                      </span>
                    </div>
                  )}
                  <div ref={endRef} />
                </div>

                {/* Quick Reply Chips */}
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar border-t border-slate-900/6 dark:border-white/8 px-3 pt-2.5 pb-1.5">
                  {t.chatQuickReplies.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => void handleSend(chip)}
                      className="shrink-0 rounded-full liquid-glass-subtle px-3 py-1.5 text-[11px] font-bold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-500/15 transition-colors cursor-pointer"
                    >
                      {chip}
                    </button>
                  ))}
                </div>

                {/* Composer */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleSend();
                  }}
                  className="flex items-center gap-2 p-3 pt-1.5"
                >
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={t.chatInputPlaceholder}
                    className="flex-1 rounded-full bg-white/75 dark:bg-slate-900/65 px-4 py-2.5 text-sm text-slate-900 dark:text-white border border-slate-900/10 dark:border-white/15 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="submit"
                    aria-label={t.chatSend}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 cursor-pointer"
                  >
                    <Send className="h-4 w-4 rtl:-scale-x-100" />
                  </button>
                </form>
              </>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
