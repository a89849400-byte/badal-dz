import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { AuthUser } from '../types/marketplace';
import { ACTIVE_BACKEND, authApi } from '../services/api';

export type AuthModalMode = 'login' | 'register' | 'forgot';

interface AuthContextValue {
  currentUser: AuthUser | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isLiveBackend: boolean;
  authReady: boolean;

  authModalOpen: boolean;
  authModalMode: AuthModalMode;
  openAuthModal: (mode?: AuthModalMode, pendingAction?: () => void) => void;
  closeAuthModal: () => void;
  requireAuth: (action: () => void) => boolean;

  login: (
    email: string,
    password: string,
    rememberMe?: boolean
  ) => Promise<{ ok: boolean; user?: AuthUser; error?: 'invalid_credentials' | 'suspended' }>;
  register: (input: {
    name: string;
    email: string;
    phone: string;
    wilayaCode: string;
    password: string;
  }) => Promise<{
    ok: boolean;
    user?: AuthUser;
    needsEmailVerification?: boolean;
    error?: 'email_taken' | 'registrations_closed';
  }>;
  quickLogin: (role: 'user' | 'admin') => Promise<AuthUser>;
  logout: () => Promise<void>;
  requestPasswordReset: (
    email: string
  ) => Promise<{ ok: boolean; demoCode?: string; emailSent?: boolean }>;
  confirmPasswordReset: (email: string, code: string, newPassword: string) => Promise<boolean>;
  updateProfile: (
    patch: Partial<Pick<AuthUser, 'nameAr' | 'nameFr' | 'phone' | 'wilayaCode' | 'bioAr' | 'bioFr'>>
  ) => Promise<AuthUser | null>;
  changePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ ok: boolean; error?: 'wrong_password' }>;
  verifyPhone: () => Promise<AuthUser | null>;
  submitIdVerification: (note: string) => Promise<AuthUser | null>;
  refreshCurrentUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>('login');
  const pendingActionRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const sessionUser = await authApi.getSession();
        if (active) setCurrentUser(sessionUser);
      } finally {
        if (active) setAuthReady(true);
      }
    })();

    const unsubscribe = authApi.onAuthStateChange((nextUser) => {
      if (active) setCurrentUser(nextUser);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const runPendingAction = useCallback(() => {
    const fn = pendingActionRef.current;
    pendingActionRef.current = null;
    if (fn) {
      window.setTimeout(fn, 60);
    }
  }, []);

  const openAuthModal = useCallback((mode: AuthModalMode = 'login', pendingAction?: () => void) => {
    pendingActionRef.current = pendingAction ?? null;
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
    pendingActionRef.current = null;
  }, []);

  const requireAuth = useCallback(
    (action: () => void) => {
      if (currentUser) {
        action();
        return true;
      }
      openAuthModal('login', action);
      return false;
    },
    [currentUser, openAuthModal]
  );

  const login = useCallback(
    async (email: string, password: string, rememberMe = true) => {
      const res = await authApi.login(email, password, rememberMe);
      if (res.user) {
        setCurrentUser(res.user);
        setAuthModalOpen(false);
        runPendingAction();
        return { ok: true, user: res.user };
      }
      return { ok: false, error: res.error };
    },
    [runPendingAction]
  );

  const register = useCallback(
    async (input: {
      name: string;
      email: string;
      phone: string;
      wilayaCode: string;
      password: string;
    }) => {
      const res = await authApi.register(input);
      if (res.needsEmailVerification) {
        return { ok: true, needsEmailVerification: true };
      }
      if (res.user) {
        setCurrentUser(res.user);
        setAuthModalOpen(false);
        runPendingAction();
        return { ok: true, user: res.user };
      }
      return { ok: false, error: res.error };
    },
    [runPendingAction]
  );

  const quickLogin = useCallback(
    async (role: 'user' | 'admin') => {
      const user = await authApi.quickLogin(role);
      setCurrentUser(user);
      setAuthModalOpen(false);
      runPendingAction();
      return user;
    },
    [runPendingAction]
  );

  const logout = useCallback(async () => {
    await authApi.logout();
    setCurrentUser(null);
  }, []);

  const requestPasswordReset = useCallback((email: string) => {
    return authApi.requestPasswordReset(email);
  }, []);

  const confirmPasswordReset = useCallback(
    (email: string, code: string, newPassword: string) => {
      return authApi.confirmPasswordReset(email, code, newPassword);
    },
    []
  );

  const updateProfile = useCallback(
    async (
      patch: Partial<Pick<AuthUser, 'nameAr' | 'nameFr' | 'phone' | 'wilayaCode' | 'bioAr' | 'bioFr'>>
    ) => {
      if (!currentUser) return null;
      const updated = await authApi.updateProfile(currentUser.id, patch);
      if (updated) setCurrentUser(updated);
      return updated;
    },
    [currentUser]
  );

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (!currentUser) return { ok: false, error: 'wrong_password' as const };
      return authApi.changePassword(currentUser.id, currentPassword, newPassword);
    },
    [currentUser]
  );

  const verifyPhone = useCallback(async () => {
    if (!currentUser) return null;
    const updated = await authApi.verifyPhone(currentUser.id);
    if (updated) setCurrentUser(updated);
    return updated;
  }, [currentUser]);

  const submitIdVerification = useCallback(
    async (note: string) => {
      if (!currentUser) return null;
      const updated = await authApi.submitIdVerification(currentUser.id, note);
      if (updated) setCurrentUser(updated);
      return updated;
    },
    [currentUser]
  );

  const refreshCurrentUser = useCallback(async () => {
    const refreshed = await authApi.getSession();
    setCurrentUser(refreshed);
  }, []);

  const isLiveBackend = ACTIVE_BACKEND === 'supabase';

  const value = useMemo<AuthContextValue>(
    () => ({
      currentUser,
      isAuthenticated: Boolean(currentUser),
      isAdmin: currentUser?.role === 'admin',
      isLiveBackend,
      authReady,
      authModalOpen,
      authModalMode,
      openAuthModal,
      closeAuthModal,
      requireAuth,
      login,
      register,
      quickLogin,
      logout,
      requestPasswordReset,
      confirmPasswordReset,
      updateProfile,
      changePassword,
      verifyPhone,
      submitIdVerification,
      refreshCurrentUser,
    }),
    [
      currentUser,
      isLiveBackend,
      authReady,
      authModalOpen,
      authModalMode,
      openAuthModal,
      closeAuthModal,
      requireAuth,
      login,
      register,
      quickLogin,
      logout,
      requestPasswordReset,
      confirmPasswordReset,
      updateProfile,
      changePassword,
      verifyPhone,
      submitIdVerification,
      refreshCurrentUser,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
