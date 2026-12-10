import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { getSessionUser, signIn, signInGuest, signOut, signUp, updateProfile } from '../storage/store';
import { UserProfile } from '../storage/types';

type AuthContextValue = {
  user: UserProfile | null;
  ready: boolean;
  register: (name: string, email: string, password: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  loginGuest: () => Promise<void>;
  logout: () => Promise<void>;
  rename: (name: string) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    getSessionUser()
      .then(setUser)
      .finally(() => setReady(true));
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      ready,
      register: async (name, email, password) => {
        setUser(await signUp(name, email, password));
      },
      login: async (email, password) => {
        setUser(await signIn(email, password));
      },
      loginGuest: async () => {
        setUser(await signInGuest());
      },
      logout: async () => {
        await signOut();
        setUser(null);
      },
      rename: async (name) => {
        if (!user) {
          return;
        }
        const next = await updateProfile(user.id, name);
        if (next) {
          setUser(next);
        } else {
          throw new Error('validation.name');
        }
      },
    }),
    [ready, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
