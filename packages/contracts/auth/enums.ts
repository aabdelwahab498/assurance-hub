/** Auth-module-specific enums. Re-exports shared kernel enums used here. */
export { UserRole, Permission } from "../common/enums";

export const MfaMethod = {
  Totp: "totp",
  Sms: "sms",
  Email: "email",
  WebAuthn: "webauthn",
  RecoveryCode: "recovery-code",
} as const;
export type MfaMethod = (typeof MfaMethod)[keyof typeof MfaMethod];

export const MfaStatus = {
  Disabled: "disabled",
  Pending: "pending",
  Enabled: "enabled",
} as const;
export type MfaStatus = (typeof MfaStatus)[keyof typeof MfaStatus];

export const SessionStatus = {
  Active: "active",
  Expired: "expired",
  Revoked: "revoked",
} as const;
export type SessionStatus = (typeof SessionStatus)[keyof typeof SessionStatus];
