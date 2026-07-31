/** Auth read-intent queries. */
import type { Query } from "../common/messaging";

export type GetCurrentUserQuery = Query<"auth.getCurrentUser", Record<string, never>>;
export type GetSessionQuery = Query<"auth.getSession", { sessionId: string }>;
export type ListActiveSessionsQuery = Query<"auth.listActiveSessions", { userId: string }>;

export type AuthQuery = GetCurrentUserQuery | GetSessionQuery | ListActiveSessionsQuery;
