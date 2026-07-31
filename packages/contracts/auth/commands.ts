/** Auth write-intent commands. */
import type { Command } from "../common/messaging";
import type {
  MfaChallengeRequest,
  PasswordResetConfirmRequest,
  PasswordResetRequest,
  RefreshTokenRequest,
  SignInRequest,
  SwitchContextRequest,
} from "./dtos";

export type SignInCommand = Command<"auth.signIn", SignInRequest>;
export type SignOutCommand = Command<"auth.signOut", { sessionId: string }>;
export type VerifyMfaCommand = Command<"auth.verifyMfa", MfaChallengeRequest>;
export type RefreshTokenCommand = Command<"auth.refreshToken", RefreshTokenRequest>;
export type SwitchContextCommand = Command<"auth.switchContext", SwitchContextRequest>;
export type RequestPasswordResetCommand = Command<"auth.requestPasswordReset", PasswordResetRequest>;
export type ConfirmPasswordResetCommand = Command<"auth.confirmPasswordReset", PasswordResetConfirmRequest>;

export type AuthCommand =
  | SignInCommand
  | SignOutCommand
  | VerifyMfaCommand
  | RefreshTokenCommand
  | SwitchContextCommand
  | RequestPasswordResetCommand
  | ConfirmPasswordResetCommand;
