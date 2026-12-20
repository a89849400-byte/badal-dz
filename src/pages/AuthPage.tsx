import { useNavigate } from 'react-router-dom';
import { ArrowLeftRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { AuthModalMode } from '../context/AuthContext';
import { AuthForms } from '../components/AuthForms';

export function AuthPage({ mode = 'login' }: { mode?: AuthModalMode }) {
  const { t } = useLanguage();
  const navigate = useNavigate();

  const handleSuccess = (role: 'user' | 'admin') => {
    navigate(role === 'admin' ? '/admin' : '/dashboard', { replace: true });
  };

  return (
    <main className="mx-auto max-w-6xl px-4 pt-24 pb-12 sm:px-6 sm:pt-28">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
        {/* Brand Showcase Column */}
        <div className="hidden lg:flex lg:col-span-6 flex-col justify-between rounded-[2.5rem] liquid-glass p-9 space-y-8">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-amber-500 text-white shadow-md">
              <ArrowLeftRight className="h-6 w-6" strokeWidth={2.5} />
            </span>
            <div>
              <p className="font-ar-display text-2xl font-extrabold text-slate-900 dark:text-white leading-none">
                {t.brandName}
              </p>
              <p className="font-num text-xs font-bold tracking-wider text-emerald-700 dark:text-emerald-400">
                {t.brandSub}
              </p>
            </div>
          </div>

          <div className="space-y-5">
            <h1 className="font-ar-display text-3xl font-extrabold leading-tight text-slate-900 dark:text-white">
              {t.authShowcaseTitle}
            </h1>
            <ul className="space-y-3.5 text-sm font-medium text-slate-700 dark:text-slate-200">
              {[t.authShowcasePoint1, t.authShowcasePoint2, t.authShowcasePoint3].map((pt) => (
                <li key={pt} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl bg-emerald-500/10 border border-emerald-500/20 p-4 flex items-center gap-3 text-xs font-semibold text-emerald-900 dark:text-emerald-200">
            <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{t.footerDemoNote}</span>
          </div>
        </div>

        {/* Auth Form Card */}
        <div className="lg:col-span-6 mx-auto w-full max-w-lg rounded-[2.25rem] liquid-glass-strong p-6 sm:p-8 shadow-2xl">
          <AuthForms
            initialMode={mode}
            onSuccess={handleSuccess}
            onModeChange={(next) => {
              if (next === 'login') navigate('/login', { replace: true });
              if (next === 'register') navigate('/register', { replace: true });
            }}
          />
        </div>
      </div>
    </main>
  );
}
