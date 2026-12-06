import { createContext, useContext } from "react";

export type SessionUser = { id: string; name: string };

export type Session = {
  user: SessionUser | null;
  login: (name: string) => Promise<void>;
  logout: () => void;
};

export const SessionContext = createContext<Session | null>(null);

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession must be used in SessionProvider");
  return session;
}

/** For screens that only render once someone is logged in. */
export function useCurrentUser(): SessionUser {
  const { user } = useSession();
  if (!user) throw new Error("useCurrentUser called while logged out");
  return user;
}
