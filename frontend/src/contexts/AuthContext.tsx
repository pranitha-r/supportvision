import { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from 'react';
import { useAuthStore } from '../store/authStore';
import * as authService from '../services/authService';
import { User, UserRole } from '../types';

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
  }) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, token, setAuth, setUser, logout } = useAuthStore();
  const [loading, setLoading] = useState(true);

  // Revalidate the stored token on mount so a stale session logs the user out.
  useEffect(() => {
    let mounted = true;
    async function verify() {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const me = await authService.fetchMe();
        if (mounted) setUser(me);
      } catch {
        if (mounted) logout();
      } finally {
        if (mounted) setLoading(false);
      }
    }
    void verify();
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await authService.login(email, password);
      setAuth(res.user, res.token);
      return res.user;
    },
    [setAuth]
  );

  const register = useCallback(
    async (payload: { name: string; email: string; password: string; role: UserRole }) => {
      const res = await authService.register(payload);
      setAuth(res.user, res.token);
      return res.user;
    },
    [setAuth]
  );

  const value = useMemo<AuthContextValue>(
    () => ({ user, isAuthenticated, loading, login, register, logout }),
    [user, isAuthenticated, loading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
