/** Auth domain events. */
import type { DomainEvent } from "../common/messaging";
import type { ID } from "../common/primitives";

export type UserSignedInEvent = DomainEvent<"auth.userSignedIn", { userId: ID; sessionId: ID }>;
export type UserSignedOutEvent = DomainEvent<"auth.userSignedOut", { userId: ID; sessionId: ID }>;
export type MfaEnrolledEvent = DomainEvent<"auth.mfaEnrolled", { userId: ID; method: string }>;
export type SessionRevokedEvent = DomainEvent<"auth.sessionRevoked", { sessionId: ID; reason: string }>;
export type TokenRefreshedEvent = DomainEvent<"auth.tokenRefreshed", { sessionId: ID }>;
export type PasswordResetRequestedEvent = DomainEvent<"auth.passwordResetRequested", { userId: ID }>;

export type AuthEvent =
  | UserSignedInEvent
  | UserSignedOutEvent
  | MfaEnrolledEvent
  | SessionRevokedEvent
  | TokenRefreshedEvent
  | PasswordResetRequestedEvent;
