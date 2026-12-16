import { createContext, useCallback, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/utils/supabase';
import type { AuthUser, UserRole } from '@/types/auth';
import { telegramService } from '@/services/telegram';
import { notifyServerLoginEvent } from '@/features/auth/utils/login-event-client';
import { fetchAuthUserWithRole } from '@/features/auth/utils/profile-loader';

interface AuthContextValue {
  user: AuthUser | null;
  session: Session | null;
  loading: boolean;
  role: UserRole;
  isAdmin: boolean;
  signIn: (
    email: string,
    password: string,
  ) => Promise<{ error: string | null }>;
  signUp: (
    email: string,
    password: string,
  ) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  const loadUserWithRole = useCallback(async (sessionUser: User | null) => {
    if (!sessionUser) {
      setUser(null);
      setLoading(false);
      return null;
    }

    const authUser = await fetchAuthUserWithRole(sessionUser);
    setUser(authUser);
    setLoading(false);
    return authUser;
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      setSession(currentSession);
      void loadUserWithRole(currentSession?.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      void loadUserWithRole(nextSession?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, [loadUserWithRole]);

  const role: UserRole = user?.role ?? 'cashier';
  const isAdmin = role === 'admin';

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      return { error: error.message };
    }

    if (data.session) {
      setSession(data.session);
    }

    if (data.user) {
      await loadUserWithRole(data.user);
    }

    if (data.session?.access_token) {
      void notifyServerLoginEvent(data.session.access_token);
    }

    return { error: null };
  };

  const signUp = async (email: string, password: string) => {
    const { error } = await supabase.auth.signUp({ email, password });
    return { error: error?.message ?? null };
  };

  const signOut = async () => {
    setLoading(true);
    try {
      if (user) {
        void telegramService.sendLogoutNotification({
          email: user.email ?? '',
          role: user.role,
          fullName: user.fullName,
        });
      }
      await supabase.auth.signOut();
      setUser(null);
      setSession(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, session, loading, role, isAdmin, signIn, signUp, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}
