import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LogIn,
  ShieldCheck,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { WILAYAS } from '../data/wilayas';
import { useLanguage } from '../context/LanguageContext';
import { useAuth, type AuthModalMode } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';

interface AuthFormsProps {
  initialMode?: AuthModalMode;
  onSuccess?: (role: 'user' | 'admin') => void;
  onModeChange?: (mode: AuthModalMode) => void;
}

export function AuthForms({
  initialMode = 'login',
  onSuccess,
  onModeChange,
}: AuthFormsProps) {
  const { t, pick } = useLanguage();
  const { login, register, quickLogin, requestPasswordReset, confirmPasswordReset, isLiveBackend } = useAuth();
  const { showToast } = useMarketplace();

  const [mode, setMode] = useState<AuthModalMode>(initialMode);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  // Register fields
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regWilaya, setRegWilaya] = useState('16');
  const [regPassword, setRegPassword] = useState('');

  // Forgot fields
  const [resetEmail, setResetEmail] = useState('');
  const [resetStep, setResetStep] = useState<1 | 2>(1);
  const [resetDemoCode, setResetDemoCode] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');

  useEffect(() => {
    setMode(initialMode);
    setErrorMsg('');
    setInfoMsg('');
  }, [initialMode]);

  const switchMode = (next: AuthModalMode) => {
    setMode(next);
    setErrorMsg('');
    setInfoMsg('');
    setShowPassword(false);
    if (next === 'forgot') setResetStep(1);
    onModeChange?.(next);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const res = await login(loginEmail, loginPassword, rememberMe);
      if (!res.ok) {
        setErrorMsg(res.error === 'suspended' ? t.authErrSuspended : t.authErrInvalid);
        return;
      }
      if (res.user) {
        showToast(`${t.authWelcomeToast} ${pick(res.user.nameAr, res.user.nameFr)}`, 'emerald');
        onSuccess?.(res.user.role);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (regPassword.length < 8) {
      setErrorMsg(t.authPasswordError);
      return;
    }
    setSubmitting(true);
    try {
      const res = await register({
        name: regName,
        email: regEmail,
        phone: regPhone,
        wilayaCode: regWilaya,
        password: regPassword,
      });
      if (!res.ok) {
        setErrorMsg(res.error === 'registrations_closed' ? t.authErrClosed : t.authErrEmailTaken);
        return;
      }
      if (res.needsEmailVerification) {
        setInfoMsg(t.authVerifyEmailNotice);
        setMode('login');
        return;
      }
      if (res.user) {
        showToast(`${t.authWelcomeToast} ${pick(res.user.nameAr, res.user.nameFr)}`, 'emerald');
        onSuccess?.(res.user.role);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetStep1 = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const res = await requestPasswordReset(resetEmail);
      if (!res.ok) {
        setErrorMsg(t.authResetNotFound);
        return;
      }
      if (res.emailSent) {
        setInfoMsg(t.authResetEmailSentNotice);
        setMode('login');
        return;
      }
      setResetDemoCode(res.demoCode ?? '482910');
      setResetStep(2);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetStep2 = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (resetNewPassword.length < 8) {
      setErrorMsg(t.authPasswordError);
      return;
    }
    setSubmitting(true);
    try {
      const ok = await confirmPasswordReset(resetEmail, resetCode, resetNewPassword);
      if (!ok) {
        setErrorMsg(t.authResetInvalidCode);
        return;
      }
      setInfoMsg(t.authResetSuccess);
      setLoginEmail(resetEmail);
      switchMode('login');
      setInfoMsg(t.authResetSuccess);
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemo = async (role: 'user' | 'admin') => {
    setErrorMsg('');
    setSubmitting(true);
    try {
      const user = await quickLogin(role);
      showToast(`${t.authWelcomeToast} ${pick(user.nameAr, user.nameFr)}`, 'emerald');
      onSuccess?.(user.role);
    } finally {
      setSubmitting(false);
    }
  };

  const inputBase =
    'auth-input w-full rounded-2xl bg-white/75 dark:bg-slate-900/65 px-4 py-3 text-sm font-medium text-slate-900 dark:text-white border border-slate-900/12 dark:border-white/15 focus:outline-none focus:border-emerald-500';

  return (
    <div className="space-y-5">
      {/* Segmented Login / Register Switcher */}
      {mode !== 'forgot' && (
        <div className="grid grid-cols-2 gap-1 rounded-full bg-slate-900/[0.05] dark:bg-white/[0.08] p-1">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`flex items-center justify-center gap-1.5 rounded-full py-2 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              mode === 'login'
                ? 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <LogIn className="h-4 w-4" />
            <span>{t.navSignIn}</span>
          </button>
          <button
            type="button"
            onClick={() => switchMode('register')}
            className={`flex items-center justify-center gap-1.5 rounded-full py-2 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              mode === 'register'
                ? 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <UserPlus className="h-4 w-4" />
            <span>{t.navSignUp}</span>
          </button>
        </div>
      )}

      {/* Heading */}
      <div className="space-y-1">
        <h2 className="font-ar-display text-xl font-extrabold text-slate-900 dark:text-white">
          {mode === 'login'
            ? t.authSignInTitle
            : mode === 'register'
            ? t.authSignUpTitle
            : t.authForgotTitle}
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
          {mode === 'login'
            ? t.authSignInSubtitle
            : mode === 'register'
            ? t.authSignUpSubtitle
            : t.authForgotSubtitle}
        </p>
      </div>

      {/* Feedback Messages */}
      {infoMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl bg-emerald-500/12 border border-emerald-500/25 px-3.5 py-2.5 text-xs font-bold text-emerald-800 dark:text-emerald-300"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{infoMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-2xl bg-rose-500/12 border border-rose-500/25 px-3.5 py-2.5 text-xs font-bold text-rose-700 dark:text-rose-300"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* LOGIN FORM */}
      {mode === 'login' && (
        <form onSubmit={handleLogin} className="space-y-4">
          <div className="auth-field space-y-1.5">
            <label htmlFor="login-email" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
              {t.authEmailLabel}
            </label>
            <span id="login-email-hint" className="block text-[11px] text-slate-500 dark:text-slate-400">
              {t.authEmailHint}
            </span>
            <input
              id="login-email"
              name="email"
              type="email"
              required
              spellCheck={false}
              autoComplete="username"
              enterKeyHint="next"
              aria-describedby="login-email-hint"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              placeholder="amine@badaldz.dz"
              className={`${inputBase} font-num`}
            />
            <p className="auth-error-msg items-center gap-1 text-[11px] font-bold text-rose-700 dark:text-rose-300">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{t.authEmailError}</span>
            </p>
          </div>

          <div className="auth-field space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="login-password" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                {t.authPasswordLabel}
              </label>
              <button
                type="button"
                onClick={() => switchMode('forgot')}
                className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                {t.authForgotLink}
              </button>
            </div>
            <div className="relative">
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                enterKeyHint="done"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className={`${inputBase} font-num pe-11`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                aria-label={showPassword ? t.authHidePassword : t.authShowPassword}
                className="absolute end-2.5 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-900/5 dark:hover:bg-white/10 cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded accent-emerald-600"
            />
            <span>{t.authRememberMe}</span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 disabled:opacity-60 active:scale-[0.98] transition-all cursor-pointer"
          >
            <LogIn className="h-4.5 w-4.5" />
            <span>{t.authSignInBtn}</span>
          </button>
        </form>
      )}

      {/* REGISTER FORM */}
      {mode === 'register' && (
        <form onSubmit={handleRegister} className="space-y-3.5">
          <div className="space-y-1.5">
            <label htmlFor="reg-name" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
              {t.authNameLabel}
            </label>
            <input
              id="reg-name"
              name="full-name"
              type="text"
              required
              autoComplete="name"
              enterKeyHint="next"
              value={regName}
              onChange={(e) => setRegName(e.target.value)}
              placeholder={t.authNamePlaceholder}
              className={inputBase}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="auth-field space-y-1.5">
              <label htmlFor="reg-email" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                {t.authEmailLabel}
              </label>
              <input
                id="reg-email"
                name="email"
                type="email"
                required
                spellCheck={false}
                autoComplete="username"
                enterKeyHint="next"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                placeholder="you@example.com"
                className={`${inputBase} font-num`}
              />
              <p className="auth-error-msg items-center gap-1 text-[11px] font-bold text-rose-700 dark:text-rose-300">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{t.authEmailError}</span>
              </p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reg-phone" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                {t.authPhoneLabel}
              </label>
              <input
                id="reg-phone"
                name="tel"
                type="tel"
                required
                autoComplete="tel"
                enterKeyHint="next"
                value={regPhone}
                onChange={(e) => setRegPhone(e.target.value)}
                placeholder={t.authPhonePlaceholder}
                className={`${inputBase} font-num`}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-wilaya" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
              {t.authWilayaLabel}
            </label>
            <select
              id="reg-wilaya"
              name="wilaya"
              value={regWilaya}
              onChange={(e) => setRegWilaya(e.target.value)}
              className="w-full rounded-2xl bg-white/75 dark:bg-slate-900/75 px-4 py-3 text-sm font-semibold text-slate-900 dark:text-white border border-slate-900/12 dark:border-white/15 focus:outline-none focus:border-emerald-500"
            >
              {WILAYAS.map((w) => (
                <option key={w.code} value={w.code}>
                  {w.code} - {pick(w.nameAr, w.nameFr)}
                </option>
              ))}
            </select>
          </div>

          <div className="auth-field space-y-1.5">
            <label htmlFor="reg-password" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
              {t.authPasswordLabel}
            </label>
            <span id="reg-password-rules" className="auth-rules-list block text-[11px] text-slate-500 dark:text-slate-400">
              {t.authPasswordRules}
            </span>
            <div className="relative">
              <input
                id="reg-password"
                name="new-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                enterKeyHint="done"
                aria-describedby="reg-password-rules"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                placeholder="••••••••"
                className={`${inputBase} font-num pe-11`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                aria-label={showPassword ? t.authHidePassword : t.authShowPassword}
                className="absolute end-2.5 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-900/5 dark:hover:bg-white/10 cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p className="auth-error-msg items-center gap-1 text-[11px] font-bold text-rose-700 dark:text-rose-300">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{t.authPasswordError}</span>
            </p>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 disabled:opacity-60 active:scale-[0.98] transition-all cursor-pointer"
          >
            <UserPlus className="h-4.5 w-4.5" />
            <span>{t.authSignUpBtn}</span>
          </button>
        </form>
      )}

      {/* FORGOT PASSWORD FORM */}
      {mode === 'forgot' && (
        <div className="space-y-4">
          {resetStep === 1 ? (
            <form onSubmit={handleResetStep1} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="reset-email" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                  {t.authEmailLabel}
                </label>
                <input
                  id="reset-email"
                  name="email"
                  type="email"
                  required
                  spellCheck={false}
                  autoComplete="username"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="amine@badaldz.dz"
                  className={`${inputBase} font-num`}
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3.5 text-sm font-extrabold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
              >
                <KeyRound className="h-4 w-4" />
                <span>{t.authResetSendBtn}</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleResetStep2} className="space-y-3.5">
              <div className="rounded-2xl bg-amber-500/12 border border-amber-500/25 px-3.5 py-2.5 text-xs font-bold text-amber-900 dark:text-amber-300">
                {t.authResetDemoHint} <span className="font-num tracking-wider">{resetDemoCode}</span>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="reset-code" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                  {t.authResetCodeLabel}
                </label>
                <input
                  id="reset-code"
                  type="text"
                  inputMode="numeric"
                  required
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  placeholder="482910"
                  className={`${inputBase} font-num tracking-widest`}
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="reset-new-pw" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                  {t.authNewPasswordLabel}
                </label>
                <input
                  id="reset-new-pw"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={resetNewPassword}
                  onChange={(e) => setResetNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`${inputBase} font-num`}
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3.5 text-sm font-extrabold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{t.authResetConfirmBtn}</span>
              </button>
            </form>
          )}

          <button
            type="button"
            onClick={() => switchMode('login')}
            className="w-full text-center text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400 cursor-pointer"
          >
            {t.authBackToSignIn}
          </button>
        </div>
      )}

      {/* Instant Demo Accounts (only in local preview mode) */}
      {!isLiveBackend && (
        <div className="space-y-3 border-t border-slate-900/8 dark:border-white/10 pt-4">
          <p className="text-center text-[11px] font-bold text-slate-500 dark:text-slate-400">
            {t.authDemoDivider}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleQuickDemo('user')}
              className="flex items-center justify-center gap-2 rounded-2xl liquid-glass-subtle border border-emerald-500/25 px-3 py-2.5 text-xs font-bold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-500/12 transition-colors cursor-pointer"
            >
              <UserCheck className="h-4 w-4 shrink-0" />
              <span>{t.authDemoUserBtn}</span>
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleQuickDemo('admin')}
              className="flex items-center justify-center gap-2 rounded-2xl liquid-glass-subtle border border-amber-500/30 px-3 py-2.5 text-xs font-bold text-amber-800 dark:text-amber-300 hover:bg-amber-500/12 transition-colors cursor-pointer"
            >
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>{t.authDemoAdminBtn}</span>
            </button>
          </div>
          <p className="font-num text-center text-[10.5px] text-slate-500 dark:text-slate-400">
            {t.authDemoCredentialsNote}
          </p>
        </div>
      )}
    </div>
  );
}
