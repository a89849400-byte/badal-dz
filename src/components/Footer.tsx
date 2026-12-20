import { Link } from 'react-router-dom';
import { ArrowLeftRight, MapPin, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';

import { ACTIVE_BACKEND } from '../services/api';

export function Footer() {
  const { t, lang, toggleLang } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const isLive = ACTIVE_BACKEND === 'supabase';

  return (
    <footer className="mt-16 px-4 pb-8 sm:px-6">
      <div className="liquid-glass mx-auto max-w-7xl rounded-3xl px-6 py-8 sm:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          {/* Brand */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-amber-500 text-white shadow-sm">
                <ArrowLeftRight className="h-5 w-5" strokeWidth={2.5} />
              </span>
              <div>
                <p className="font-ar-display text-lg font-extrabold text-slate-900 dark:text-white leading-none">
                  {t.brandName}
                </p>
                <p className="font-num text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  {t.brandSub}
                </p>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300 max-w-xs">
              {t.footerDesc}
            </p>
          </div>

          {/* Links */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">{t.footerLinks}</h3>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
              <li>
                <Link to="/" className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors">
                  {t.navDiscover}
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors">
                  {t.navDashboard}
                </Link>
              </li>
              <li className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={toggleLang}
                  className="liquid-glass-subtle rounded-full px-3 py-1 text-xs font-bold hover:text-emerald-700 dark:hover:text-emerald-300 cursor-pointer"
                >
                  {lang === 'ar' ? 'Français (LTR)' : 'العربية (RTL)'}
                </button>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="liquid-glass-subtle rounded-full px-3 py-1 text-xs font-bold hover:text-emerald-700 dark:hover:text-emerald-300 cursor-pointer"
                >
                  {theme === 'dark' ? t.switchToLight : t.switchToDark}
                </button>
              </li>
            </ul>
          </div>

          {/* Coverage & Safety */}
          <div className="space-y-3">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
              <MapPin className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>{t.footerCoverage}</span>
            </h3>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {t.footerCoverageDesc}
            </p>
            <div className="flex items-start gap-2 rounded-2xl bg-emerald-500/10 p-3 text-xs font-medium text-emerald-900 dark:text-emerald-200">
              <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
              <span>{isLive ? t.footerLiveNote : t.footerDemoNote}</span>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-slate-900/8 dark:border-white/10 pt-5 text-xs text-slate-500 dark:text-slate-400 sm:flex-row">
          <p className="font-num">© 2026 BadalDZ (بدّل). {t.footerRights}.</p>
          <p>58 Wilayas · DZ</p>
        </div>
      </div>
    </footer>
  );
}
