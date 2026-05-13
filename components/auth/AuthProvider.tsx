"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { API_ROUTES } from "@/config";
import type { AuthUser } from "@/types";

type AuthContextValue = {
  user: AuthUser | null;
  isLoading: boolean;
  error: string | null;
  refreshUser: () => Promise<AuthUser | null>;
  signOut: () => Promise<void>;
};

type MeApiResponse = {
  authenticated?: boolean;
  user?: AuthUser;
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function fetchAuthenticatedUser(): Promise<AuthUser | null> {
  const res = await fetch(API_ROUTES.authMe, {
    credentials: "include",
    cache: "no-store",
  });

  if (res.status === 401) return null;
  if (!res.ok) throw new Error("Could not verify your session.");

  const data = (await res.json()) as MeApiResponse;
  return data.user ?? null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshUser = useCallback(async (): Promise<AuthUser | null> => {
    setIsLoading(true);
    setError(null);
    try {
      const next = await fetchAuthenticatedUser();
      setUser(next);
      return next;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not verify your session.";
      setError(message);
      setUser(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const signOut = useCallback(async (): Promise<void> => {
    await fetch(API_ROUTES.authLogout, {
      method: "POST",
      credentials: "include",
    });
    setUser(null);
    setError(null);
  }, []);

  useEffect(() => {
    // Mount-side fetch: AuthProvider exists to hydrate the user from the
    // session cookie. The state update is part of that synchronization.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refreshUser();
  }, [refreshUser]);

  const value = useMemo<AuthContextValue>(
    () => ({ user, isLoading, error, refreshUser, signOut }),
    [user, isLoading, error, refreshUser, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider.");
  }
  return ctx;
}
