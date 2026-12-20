import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowLeftRight,
  Compass,
  LayoutDashboard,
  MessageCircle,
  Moon,
  Plus,
  Sun,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { useMarketplace } from '../context/MarketplaceContext';

export function LiquidNavbar() {
  const { t, lang, toggleLang } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const { openCreateWizard, openChatDrawer, totalUnread } = useMarketplace();
  const location = useLocation();
  const [scrolledFallback, setScrolledFallback] = useState(false);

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

  const isDashboard = location.pathname.startsWith('/dashboard');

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
          className="flex items-center gap-2 shrink-0 rounded-full pe-2 focus-visible:outline-emerald-600"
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
              !isDashboard
                ? 'bg-white dark:bg-slate-800/90 text-emerald-700 dark:text-emerald-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Compass className="h-4 w-4" />
            <span>{t.navDiscover}</span>
          </Link>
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
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Mobile Dashboard icon */}
          <Link
            to={isDashboard ? '/' : '/dashboard'}
            aria-label={isDashboard ? t.navDiscover : t.navDashboard}
            className="md:hidden flex h-9 w-9 items-center justify-center rounded-full liquid-glass-subtle text-slate-700 dark:text-slate-200 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors"
          >
            {isDashboard ? <Compass className="h-4 w-4" /> : <LayoutDashboard className="h-4 w-4" />}
          </Link>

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

          {/* Post Ad CTA */}
          <button
            type="button"
            onClick={openCreateWizard}
            aria-label={t.navPostAd}
            className="flex h-9 items-center gap-1.5 rounded-full bg-emerald-600 px-3 sm:px-4 text-xs sm:text-sm font-bold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 active:scale-[0.97] transition-all cursor-pointer"
          >
            <Plus className="h-4 w-4 shrink-0" strokeWidth={2.5} />
            <span className="hidden sm:inline whitespace-nowrap">{t.navPostAd}</span>
          </button>
        </div>
      </nav>
    </header>
  );
}
