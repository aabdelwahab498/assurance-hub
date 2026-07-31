/** Auth service interfaces. Documentation-only — no implementations. */
import type { ID } from "../common/primitives";
import type { AuthContext, Session } from "./models";
import type {
  CurrentUserResponse,
  MfaChallengeRequest,
  MfaChallengeResponse,
  PasswordResetConfirmRequest,
  PasswordResetRequest,
  RefreshTokenRequest,
  RefreshTokenResponse,
  SignInRequest,
  SignInResponse,
  SwitchContextRequest,
  SwitchContextResponse,
} from "./dtos";

export interface AuthService {
  /**
   * Required permission: none (public endpoint).
   * REST endpoint: `POST /api/v1/auth/sign-in`
   */
  signIn(request: SignInRequest): Promise<SignInResponse>;

  /**
   * Required permission: none (requires valid session).
   * REST endpoint: `POST /api/v1/auth/sign-out`
   */
  signOut(sessionId: ID): Promise<void>;

  /**
   * Required permission: none (public endpoint, tied to a pending challenge).
   * REST endpoint: `POST /api/v1/auth/mfa/verify`
   */
  verifyMfa(request: MfaChallengeRequest): Promise<MfaChallengeResponse>;

  /**
   * Required permission: none (requires valid refresh token).
   * REST endpoint: `POST /api/v1/auth/token/refresh`
   */
  refreshToken(request: RefreshTokenRequest): Promise<RefreshTokenResponse>;

  /**
   * Required permission: none (requires valid session).
   * REST endpoint: `GET /api/v1/auth/me`
   */
  getCurrentUser(): Promise<CurrentUserResponse>;

  /**
   * Required permission: none (requires valid session; target tenant/workspace membership enforced server-side).
   * REST endpoint: `POST /api/v1/auth/context/switch`
   */
  switchContext(request: SwitchContextRequest): Promise<SwitchContextResponse>;

  /**
   * Required permission: none (public endpoint).
   * REST endpoint: `POST /api/v1/auth/password/reset-request`
   */
  requestPasswordReset(request: PasswordResetRequest): Promise<void>;

  /**
   * Required permission: none (public endpoint, requires valid reset token).
   * REST endpoint: `POST /api/v1/auth/password/reset-confirm`
   */
  confirmPasswordReset(request: PasswordResetConfirmRequest): Promise<void>;

  /**
   * Required permission: `Permission.AuditRead` (self-service session listing is exempt).
   * REST endpoint: `GET /api/v1/auth/sessions`
   */
  listActiveSessions(userId: ID): Promise<Session[]>;

  /**
   * Required permission: none (requires valid session; user can revoke their own sessions).
   * REST endpoint: `DELETE /api/v1/auth/sessions/{sessionId}`
   */
  revokeSession(sessionId: ID): Promise<void>;

  /**
   * Required permission: none (requires valid session).
   * REST endpoint: `GET /api/v1/auth/context`
   */
  getAuthContext(): Promise<AuthContext>;
}
