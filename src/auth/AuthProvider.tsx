import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { api, onUnauthorized, tokenStore } from '../api/client';
import { queryKeys } from '../api/hooks';
import type { User } from '../api/types';

type AuthStatus = 'anonymous' | 'loading' | 'authenticated' | 'error';

interface AuthContextValue {
  status: AuthStatus;
  user: User | null;
  /** Shown on the login page after a forced sign-out (expired or revoked session). */
  notice: string | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  retry: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState(tokenStore.get);
  const [notice, setNotice] = useState<string | null>(null);

  // The profile (and so the role) is re-validated from the server, never trusted from storage.
  const me = useQuery({ queryKey: queryKeys.me, queryFn: api.me, enabled: Boolean(token), staleTime: 60_000 });

  const endSession = useCallback(
    (reason: string | null) => {
      tokenStore.clear();
      queryClient.clear();
      setToken(null);
      setNotice(reason);
    },
    [queryClient],
  );

  useEffect(() => {
    onUnauthorized(() => endSession('Your session has ended. Please sign in again.'));
    // Signing out in one tab signs out every tab.
    const onStorage = (event: StorageEvent) => {
      if (event.key === tokenStore.key && !event.newValue) endSession(null);
    };
    window.addEventListener('storage', onStorage);
    return () => {
      onUnauthorized(null);
      window.removeEventListener('storage', onStorage);
    };
  }, [endSession]);

  const login = useCallback(
    async (username: string, password: string) => {
      const result = await api.login(username, password);
      tokenStore.set(result.token);
      queryClient.setQueryData(queryKeys.me, result.user);
      setNotice(null);
      setToken(result.token);
    },
    [queryClient],
  );

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } finally {
      endSession(null);
    }
  }, [endSession]);

  const value = useMemo<AuthContextValue>(() => {
    let status: AuthStatus = 'anonymous';
    if (token) status = me.data ? 'authenticated' : me.isError ? 'error' : 'loading';
    return { status, user: token ? (me.data ?? null) : null, notice, login, logout, retry: () => me.refetch() };
  }, [token, me, notice, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
