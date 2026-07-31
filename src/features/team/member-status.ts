import type { TokenTone } from "@/shared/utils/mappings";
import type { MemberStatus } from "@/services/team/types";
import type { UserRole } from "@/shared/enums";

export const memberStatusTone: Record<MemberStatus, TokenTone> = {
  active: "success",
  invited: "info",
  suspended: "critical",
};

export const roleOptions: { label: string; value: UserRole }[] = [
  { label: "Owner", value: "owner" as UserRole },
  { label: "Admin", value: "admin" as UserRole },
  { label: "Maintainer", value: "maintainer" as UserRole },
  { label: "Engineer", value: "engineer" as UserRole },
  { label: "Developer", value: "developer" as UserRole },
  { label: "Auditor", value: "auditor" as UserRole },
  { label: "Viewer", value: "viewer" as UserRole },
];
