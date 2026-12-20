import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

type ResolvedTheme = 'light' | 'dark';

interface ThemeContextValue {
  theme: ResolvedTheme;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const STORAGE_KEY = 'color-scheme';

function getSystemScheme(): ResolvedTheme {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getStoredOverride(): ResolvedTheme | null {
  try {
    const val = window.localStorage.getItem(STORAGE_KEY);
    return val === 'light' || val === 'dark' ? val : null;
  } catch {
    return null;
  }
}

function applySchemeToDocument(override: ResolvedTheme | null): ResolvedTheme {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (meta) {
    meta.content = override ?? 'light dark';
  }
  const resolved = override ?? getSystemScheme();
  document.documentElement.classList.toggle('dark', resolved === 'dark');
  return resolved;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ResolvedTheme>(() => {
    if (typeof window === 'undefined') return 'light';
    return getStoredOverride() ?? getSystemScheme();
  });

  useEffect(() => {
    applySchemeToDocument(getStoredOverride());

    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemChange = () => {
      if (!getStoredOverride()) {
        setTheme(applySchemeToDocument(null));
      }
    };

    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        const next = e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : null;
        setTheme(applySchemeToDocument(next));
      }
    };

    mql.addEventListener('change', handleSystemChange);
    window.addEventListener('storage', handleStorage);
    return () => {
      mql.removeEventListener('change', handleSystemChange);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  /**
   * Modern Web Guidance two-state override:
   * - Toggle to opposite of currently rendered scheme
   * - If target differs from system preference, store it literally
   * - If target matches system preference, remove stored value to revert to system
   */
  const toggleTheme = useCallback(() => {
    const current = getStoredOverride() ?? getSystemScheme();
    const target: ResolvedTheme = current === 'dark' ? 'light' : 'dark';
    const system = getSystemScheme();

    try {
      if (target === system) {
        window.localStorage.removeItem(STORAGE_KEY);
        setTheme(applySchemeToDocument(null));
      } else {
        window.localStorage.setItem(STORAGE_KEY, target);
        setTheme(applySchemeToDocument(target));
      }
    } catch {
      setTheme(applySchemeToDocument(target));
    }
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
