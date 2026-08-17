"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

export interface SessionUser {
  userId: string;
  role: "seeker" | "employer" | "admin";
  name: string;
  emailVerified: boolean;
}

interface SessionContextValue {
  user: SessionUser | null;
  loading: boolean;
  refresh: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/me");
      const data = await res.json();
      setUser(data.user ?? null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: fetch session on mount, the documented pattern for syncing with an external data source
    refresh();
  }, [refresh]);

  return (
    <SessionContext.Provider value={{ user, loading, refresh }}>
      {children}
    </SessionContext.Provider>
  );
}

/**
 * Reads the single, app-wide session instead of each caller fetching its
 * own copy. This matters because Navbar lives in the root layout and never
 * unmounts during client-side navigation — a component-local fetch (the
 * old useSession hook) only ran once on first page load, so after logging
 * in on /login the navbar kept showing the signed-out state until a full
 * page reload re-mounted it. Login/register/logout now call refresh() from
 * this shared context directly, so every consumer (including Navbar)
 * updates immediately.
 */
export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error("useSession must be used within a SessionProvider");
  }
  return ctx;
}
