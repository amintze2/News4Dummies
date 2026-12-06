import { supabase } from "@/lib/supabase";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { SessionContext, type SessionUser } from "./sessionContext";
import { findOrCreateUser, userStillExists } from "./users";

const STORAGE_KEY = "n4d.user";

function readStoredUser(): SessionUser | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === "object" &&
      "id" in parsed &&
      "name" in parsed &&
      typeof parsed.id === "string" &&
      typeof parsed.name === "string"
    ) {
      return { id: parsed.id, name: parsed.name };
    }
  } catch {
    // fall through — corrupt value
  }
  localStorage.removeItem(STORAGE_KEY);
  return null;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(readStoredUser);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
  }, []);

  const login = useCallback(async (name: string) => {
    const row = await findOrCreateUser(supabase, name);
    const next = { id: row.id, name: row.name };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setUser(next);
  }, []);

  // A persisted user whose row was deleted would make every insert fail on
  // the foreign key; send them back to the login screen instead.
  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    void userStillExists(supabase, userId).then((exists) => {
      if (!cancelled && !exists) logout();
    });
    return () => {
      cancelled = true;
    };
  }, [userId, logout]);

  const value = useMemo(() => ({ user, login, logout }), [user, login, logout]);
  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}
