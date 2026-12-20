import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Language } from '../types/marketplace';
import { TRANSLATIONS, formatDzd } from '../i18n/translations';

type TranslationDict = (typeof TRANSLATIONS)[Language];

interface LanguageContextValue {
  lang: Language;
  dir: 'rtl' | 'ltr';
  isRtl: boolean;
  t: TranslationDict;
  toggleLang: () => void;
  setLang: (next: Language) => void;
  formatPrice: (amount: number) => string;
  pick: (ar: string, fr: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

const STORAGE_KEY = 'badaldz-lang';

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      return stored === 'fr' ? 'fr' : 'ar';
    } catch {
      return 'ar';
    }
  });

  const dir: 'rtl' | 'ltr' = lang === 'ar' ? 'rtl' : 'ltr';

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore storage errors
    }
  }, [lang, dir]);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'ar' ? 'fr' : 'ar'));
  }, []);

  const formatPrice = useCallback((amount: number) => formatDzd(amount, lang), [lang]);
  const pick = useCallback((ar: string, fr: string) => (lang === 'ar' ? ar : fr), [lang]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      dir,
      isRtl: dir === 'rtl',
      t: TRANSLATIONS[lang],
      toggleLang,
      setLang,
      formatPrice,
      pick,
    }),
    [lang, dir, toggleLang, setLang, formatPrice, pick]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
