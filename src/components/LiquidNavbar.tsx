import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  Bell,
  Compass,
  LayoutDashboard,
  LogIn,
  LogOut,
  MessageCircle,
  Moon,
  Plus,
  ShieldCheck,
  Sun,
  UserPlus,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';
import { formatRelativeTime } from '../i18n/translations';

export function LiquidNavbar() {
  const { t, lang, toggleLang, pick } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const { currentUser, isAuthenticated, isAdmin, logout } = useAuth();
  const {
    openCreateWizard,
    openChatDrawer,
    totalUnread,
    myNotifications,
    unreadNotifications,
    markNotificationsRead,
    showToast,
  } = useMarketplace();
  const location = useLocation();
  const navigate = useNavigate();

  const [scrolledFallback, setScrolledFallback] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);

  // JS scroll fallback ONLY when CSS Scroll-Driven Animations are unsupported
  useEffect(() => {
    const supportsScrollTimeline =
      typeof CSS !== 'undefined' &&
      CSS.supports('(animation-timeline: scroll()) and (animation-range: 0% 100%)');
    if (supportsScrollTimeline) return;

    const onScroll = () => setScrolledFallback(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const isDashboard = location.pathname.startsWith('/dashboard');
  const isAdminRoute = location.pathname.startsWith('/admin');

  const handleLogout = async () => {
    setAccountOpen(false);
    await logout();
    showToast(t.authLoggedOutToast, 'slate');
    navigate('/');
  };

  return (
    <header className="fixed inset-x-0 top-0 z-40 px-3 pt-3 sm:px-5 sm:pt-4 pointer-events-none">
      <nav
        aria-label="Primary navigation"
        className={`liquid-nav-scroll pointer-events-auto mx-auto flex max-w-7xl items-center justify-between gap-2 rounded-full px-3 py-2 sm:px-4 sm:py-2.5 liquid-glass transition-all duration-300 ${
          scrolledFallback ? 'liquid-nav-scrolled' : ''
        }`}
      >
        {/* Brand */}
        <Link
          to="/"
          className="flex items-center gap-2 shrink-0 rounded-full pe-1 focus-visible:outline-emerald-600"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-emerald-600 to-amber-500 text-white shadow-sm">
            <ArrowLeftRight className="h-4 w-4" strokeWidth={2.5} />
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-ar-display text-base font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
              {t.brandName}
            </span>
            <span className="font-num text-[10px] font-semibold tracking-wider text-emerald-700 dark:text-emerald-400">
              {t.brandSub}
            </span>
          </span>
        </Link>

        {/* Center links (desktop) */}
        <div className="hidden md:flex items-center gap-1 rounded-full bg-slate-900/[0.04] dark:bg-white/[0.06] p-1">
          <Link
            to="/"
            className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition-all ${
              !isDashboard && !isAdminRoute
                ? 'bg-white dark:bg-slate-800/90 text-emerald-700 dark:text-emerald-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Compass className="h-4 w-4" />
            <span>{t.navDiscover}</span>
          </Link>
          {isAuthenticated && (
            <Link
              to="/dashboard"
              className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition-all ${
                isDashboard
                  ? 'bg-white dark:bg-slate-800/90 text-emerald-700 dark:text-emerald-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <LayoutDashboard className="h-4 w-4" />
              <span>{t.navDashboard}</span>
            </Link>
          )}
          {isAdmin && (
            <Link
              to="/admin"
              className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition-all ${
                isAdminRoute
                  ? 'bg-white dark:bg-slate-800/90 text-amber-700 dark:text-amber-300 shadow-xs'
                  : 'text-amber-700 dark:text-amber-300 hover:bg-amber-500/10'
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
              <span>{t.navAdmin}</span>
            </Link>
          )}
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Language toggle */}
          <button
            type="button"
            onClick={toggleLang}
            aria-label={lang === 'ar' ? 'Passer en français' : 'التبديل إلى العربية'}
            className="font-num flex h-9 min-w-9 items-center justify-center rounded-full liquid-glass-subtle px-2.5 text-xs font-bold text-slate-800 dark:text-slate-100 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors cursor-pointer"
          >
            {t.switchLang}
          </button>

          {/* Theme toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? t.switchToLight : t.switchToDark}
            className="flex h-9 w-9 items-center justify-center rounded-full liquid-glass-subtle text-slate-700 dark:text-amber-300 hover:text-emerald-700 dark:hover:text-amber-200 transition-colors cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {!isAuthenticated ? (
            <>
              <Link
                to="/login"
                aria-label={t.navSignIn}
                className="flex h-9 items-center gap-1.5 rounded-full liquid-glass-subtle px-3 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors"
              >
                <LogIn className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline whitespace-nowrap">{t.navSignIn}</span>
              </Link>
              <Link
                to="/register"
                aria-label={t.navSignUp}
                className="flex h-9 items-center gap-1.5 rounded-full bg-emerald-600 px-3 sm:px-4 text-xs sm:text-sm font-bold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 active:scale-[0.97] transition-all"
              >
                <UserPlus className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline whitespace-nowrap">{t.navSignUp}</span>
              </Link>
            </>
          ) : (
            <>
              {/* Notifications Bell (desktop) */}
              <div ref={notifRef} className="relative hidden sm:block">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((o) => !o);
                    setAccountOpen(false);
                  }}
                  aria-label={t.navNotifications}
                  className="relative flex h-9 w-9 items-center justify-center rounded-full liquid-glass-subtle text-slate-700 dark:text-slate-200 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors cursor-pointer"
                >
                  <Bell className="h-4 w-4" />
                  {unreadNotifications > 0 && (
                    <span className="font-num absolute -top-0.5 -end-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                      {unreadNotifications}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="liquid-glass-strong absolute top-full mt-2.5 end-0 z-50 w-80 rounded-3xl p-3 shadow-2xl space-y-2.5">
                    <div className="flex items-center justify-between px-1">
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {t.navNotifications}
                      </p>
                      {unreadNotifications > 0 && (
                        <button
                          type="button"
                          onClick={() => void markNotificationsRead()}
                          className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                        >
                          {t.markAllRead}
                        </button>
                      )}
                    </div>
                    <div className="max-h-64 overflow-y-auto space-y-1.5 pe-0.5">
                      {myNotifications.length === 0 ? (
                        <p className="py-5 text-center text-xs text-slate-500">
                          {t.noNotifications}
                        </p>
                      ) : (
                        myNotifications.slice(0, 6).map((n) => (
                          <div
                            key={n.id}
                            className={`rounded-2xl p-2.5 text-xs ${
                              n.read
                                ? 'bg-slate-900/[0.03] dark:bg-white/[0.04]'
                                : 'bg-emerald-500/12 border border-emerald-500/20'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-bold text-slate-900 dark:text-white">
                                {pick(n.titleAr, n.titleFr)}
                              </p>
                              <span className="font-num text-[10px] text-slate-500 shrink-0">
                                {formatRelativeTime(n.createdAt, lang)}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                              {pick(n.bodyAr, n.bodyFr)}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Messages */}
              <button
                type="button"
                onClick={() => openChatDrawer()}
                aria-label={t.navMessages}
                className="relative flex h-9 w-9 items-center justify-center rounded-full liquid-glass-subtle text-slate-700 dark:text-slate-200 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors cursor-pointer"
              >
                <MessageCircle className="h-4 w-4" />
                {totalUnread > 0 && (
                  <span className="font-num absolute -top-0.5 -end-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-white shadow-xs">
                    {totalUnread}
                  </span>
                )}
              </button>

              {/* Account Dropdown */}
              <div ref={accountRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setAccountOpen((o) => !o);
                    setNotifOpen(false);
                  }}
                  aria-label={t.navProfile}
                  className="flex h-9 items-center gap-2 rounded-full liquid-glass-subtle p-0.5 sm:pe-3 transition-colors cursor-pointer"
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-extrabold text-white ${
                      currentUser?.avatarColor ?? 'bg-emerald-600'
                    }`}
                  >
                    {currentUser?.initials ?? 'U'}
                  </span>
                  <span className="hidden lg:inline max-w-[100px] truncate text-xs font-bold text-slate-900 dark:text-white">
                    {currentUser ? pick(currentUser.nameAr, currentUser.nameFr) : ''}
                  </span>
                </button>

                {accountOpen && currentUser && (
                  <div className="liquid-glass-strong absolute top-full mt-2.5 end-0 z-50 w-60 rounded-3xl p-2 shadow-2xl space-y-1">
                    <div className="px-3 py-2 border-b border-slate-900/8 dark:border-white/10">
                      <p className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                        {pick(currentUser.nameAr, currentUser.nameFr)}
                      </p>
                      <p className="font-num truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {currentUser.email}
                      </p>
                      <span
                        className={`mt-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          isAdmin
                            ? 'bg-amber-500/18 text-amber-800 dark:text-amber-300'
                            : 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                        }`}
                      >
                        {isAdmin ? t.roleAdmin : t.roleUser}
                      </span>
                    </div>

                    <Link
                      to="/dashboard"
                      onClick={() => setAccountOpen(false)}
                      className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-emerald-500/12 transition-colors"
                    >
                      <LayoutDashboard className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      <span>{t.navDashboard}</span>
                    </Link>

                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setAccountOpen(false)}
                        className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-xs font-bold text-amber-800 dark:text-amber-300 hover:bg-amber-500/12 transition-colors"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        <span>{t.adminTitle}</span>
                      </Link>
                    )}

                    <button
                      type="button"
                      onClick={() => void handleLogout()}
                      className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-xs font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-500/12 transition-colors cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>{t.navSignOut}</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Post Ad CTA */}
              <button
                type="button"
                onClick={openCreateWizard}
                aria-label={t.navPostAd}
                className="flex h-9 items-center gap-1.5 rounded-full bg-emerald-600 px-2.5 sm:px-4 text-xs sm:text-sm font-bold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 active:scale-[0.97] transition-all cursor-pointer"
              >
                <Plus className="h-4 w-4 shrink-0" strokeWidth={2.5} />
                <span className="hidden sm:inline whitespace-nowrap">{t.navPostAd}</span>
              </button>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
