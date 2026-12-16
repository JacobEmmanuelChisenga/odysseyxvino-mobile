import { createContext, use, useEffect, useState, type ReactNode } from 'react';

import { registerPushNotifications, unregisterPushNotifications } from '@/lib/push-notifications';
import {
  getAuthToken,
  loadStoredToken,
  onAuthTokenChange,
  setAuthToken,
} from '@/services/api/client';
import { authApi, unwrapResource } from '@/services/api';
import { ApiError, type AuthUser } from '@/services/api/types';

type AuthContextValue = {
  user: AuthUser | null;
  token: string | null;
  ready: boolean;
  login: (phone: string, pin: string) => Promise<void>;
    register: (payload: {
      phone: string;
      otp?: string;
      pin: string;
      pin_confirmation: string;
      name: string;
      date_of_birth: string;
      chat_nickname?: string;
      accept_terms: boolean;
      accept_privacy: boolean;
      terms_version?: string;
      privacy_version?: string;
    }) => Promise<void>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    onAuthTokenChange(setToken);

    (async () => {
      try {
        const stored = await loadStoredToken();
        setToken(stored);
        if (stored) {
          const mePromise = authApi.me().then((raw) => unwrapResource(raw));
          const me = await Promise.race([
            mePromise,
            new Promise<null>((resolve) => setTimeout(() => resolve(null), 8000)),
          ]);
          if (me) {
            setUser(me);
          } else {
            await setAuthToken(null);
            setUser(null);
          }
        }
      } catch {
        await setAuthToken(null);
        setUser(null);
      } finally {
        setReady(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (!token) return;
    const t = setTimeout(() => {
      registerPushNotifications().catch(() => undefined);
    }, 2500);
    return () => clearTimeout(t);
  }, [token]);

  const value: AuthContextValue = {
    user,
    token,
    ready,
    async login(phone, pin) {
      const result = await authApi.login(phone, pin);
      await setAuthToken(result.token);
      setUser(result.user);
    },
    async register(payload: {
      phone: string;
      otp?: string;
      pin: string;
      pin_confirmation: string;
      name: string;
      date_of_birth: string;
      chat_nickname?: string;
      accept_terms: boolean;
      accept_privacy: boolean;
      terms_version?: string;
      privacy_version?: string;
    }) {
      const result = await authApi.register(payload);
      await setAuthToken(result.token);
      setUser(result.user);
    },
    async logout() {
      try {
        if (getAuthToken()) await authApi.logout();
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 401)) {
          // still clear local session
        }
      } finally {
        await unregisterPushNotifications().catch(() => undefined);
        await setAuthToken(null);
        setUser(null);
      }
    },
    async refreshMe() {
      const me = unwrapResource(await authApi.me());
      setUser(me);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = use(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
