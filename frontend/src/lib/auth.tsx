import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, setUnauthorizedHandler, tokenStore } from '@/api/client';
import type { User } from '@/api/types';

interface AuthState {
  user: User | null;
  ready: boolean;
  login: (username: string, password: string) => Promise<User>;
  register: (data: { username: string; fullName: string; password: string }) => Promise<User>;
  logout: () => void;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  const refresh = useCallback(async () => {
    if (!tokenStore.get()) return;
    setUser(await api<User>('/auth/me'));
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    refresh()
      .catch(() => logout())
      .finally(() => setReady(true));
  }, [logout, refresh]);

  const value = useMemo<AuthState>(
    () => ({
      user,
      ready,
      logout,
      refresh,
      login: async (username, password) => {
        const res = await api<{ accessToken: string; user: User }>('/auth/login', { method: 'POST', body: { username, password } });
        tokenStore.set(res.accessToken);
        setUser(res.user);
        return res.user;
      },
      register: async (data) => {
        const res = await api<{ accessToken: string; user: User }>('/auth/register', { method: 'POST', body: data });
        tokenStore.set(res.accessToken);
        setUser(res.user);
        return res.user;
      },
    }),
    [user, ready, logout, refresh],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth outside AuthProvider');
  return ctx;
}

export const homeFor = (role?: string) => (role === 'ADMIN' ? '/admin/users' : role === 'TEACHER' ? '/teacher/exams' : '/join');
