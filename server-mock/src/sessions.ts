import { readPositiveNumber } from './simulation';

// Sessions of the users, in memory like the rest of the data: a restart of the mock forgets them
export interface SessionStore {
  // Returns the token of the new session, which is what goes in the cookie
  create: (userId: number) => string;
  // undefined if there is no session with that token, or it has expired
  getUserId: (token: string) => number | undefined;
  delete: (token: string) => void;
  clear: () => void;
}

interface Session {
  userId: number;
  expiresAt: number;
}

// The lifetime counts from the creation of the session, using it doesn't extend it. With 0 it never expires
export const createSessionStore = (ttlMs: number): SessionStore => {
  const sessions = new Map<string, Session>();

  return {
    create: (userId) => {
      const token = crypto.randomUUID();
      sessions.set(token, { userId, expiresAt: ttlMs > 0 ? Date.now() + ttlMs : Infinity });
      return token;
    },
    getUserId: (token) => {
      const session = sessions.get(token);
      if (session && Date.now() >= session.expiresAt) {
        sessions.delete(token);
        return undefined;
      }
      return session?.userId;
    },
    delete: (token) => {
      sessions.delete(token);
    },
    clear: () => {
      sessions.clear();
    },
  };
};

// MOCK_SESSION_TTL_MS: how long a session lasts. Off (0) by default. Takes the variables as a parameter,
// like readSimulation
export const readSessionTtl = (env: Record<string, string | undefined>): number => (
  readPositiveNumber(env.MOCK_SESSION_TTL_MS)
);
