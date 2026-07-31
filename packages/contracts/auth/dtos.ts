/** Auth request/response DTOs. */
import type { ID, ISODateString } from "../common/primitives";
import type { AuthContext, Session, UserPrincipal } from "./models";
import type { MfaMethod } from "./enums";

export interface SignInRequest {
  email: string;
  password: string;
  tenantSlug?: string;
}

export interface SignInResponse {
  session: Session;
  principal: UserPrincipal;
  mfaRequired: boolean;
  mfaChallengeId?: ID;
}

export interface MfaChallengeRequest {
  challengeId: ID;
  method: MfaMethod;
  code: string;
}

export interface MfaChallengeResponse {
  session: Session;
  principal: UserPrincipal;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface RefreshTokenResponse {
  session: Session;
}

export interface SwitchContextRequest {
  tenantId: ID;
  workspaceId?: ID;
}

export interface SwitchContextResponse {
  context: AuthContext;
}

export interface PasswordResetRequest {
  email: string;
}

export interface PasswordResetConfirmRequest {
  token: string;
  newPassword: string;
}

export interface CurrentUserResponse {
  context: AuthContext;
  fetchedAt: ISODateString;
}
