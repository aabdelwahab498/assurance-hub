/** Team Management — DTOs. */
import type { ID, UserRole } from "../common";

export interface InviteDraft {
  email: string;
  role: UserRole;
  teamIds: ID[];
}

export interface AttachmentDraft {
  fileName: string;
  sizeBytes: number;
  contentType: string;
}

export interface MemberFacetsDto {
  roles: { value: string; count: number }[];
  statuses: { value: string; count: number }[];
}
