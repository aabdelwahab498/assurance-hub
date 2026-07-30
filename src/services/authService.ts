import { request } from "./http";
import type { AuthUser, Session } from "./types";

export interface Credentials {
  email: string;
  password: string;
  remember?: boolean;
}

export interface AuthService {
  signIn(credentials: Credentials): Promise<Session>;
  signInWithSso(provider: "microsoft" | "okta" | "github"): Promise<Session>;
  signOut(): Promise<void>;
  getSession(): Promise<Session | null>;
}

const demoUser: AuthUser = {
  id: "u1",
  name: "Dana Whitfield",
  email: "dana@northwind.io",
  role: "owner",
  organization: "Northwind Technologies",
};

const STORAGE_KEY = "asap.session";

function persist(session: Session | null) {
  if (typeof window === "undefined") return;
  if (session) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  else window.localStorage.removeItem(STORAGE_KEY);
}

function makeSession(email?: string): Session {
  return {
    user: email ? { ...demoUser, email, name: email.split("@")[0] } : demoUser,
    token: "frontend-only-placeholder-token",
    expiresAt: new Date(Date.now() + 86400000).toISOString(),
  };
}

export const authService: AuthService = {
  signIn: ({ email, password }) =>
    request(
      "/auth/sign-in",
      () => {
        if (password.length < 8) {
          throw new Error("Invalid credentials. Password must be at least 8 characters.");
        }
        const session = makeSession(email);
        persist(session);
        return session;
      },
      { latency: 700 },
    ),
  signInWithSso: (provider) =>
    request(`/auth/sso/${provider}`, () => {
      const session = makeSession();
      persist(session);
      return session;
    }),
  signOut: () =>
    request("/auth/sign-out", () => {
      persist(null);
    }),
  getSession: () =>
    request(
      "/auth/session",
      () => {
        if (typeof window === "undefined") return null;
        const raw = window.localStorage.getItem(STORAGE_KEY);
        return raw ? (JSON.parse(raw) as Session) : null;
      },
      { latency: 120 },
    ),
};
