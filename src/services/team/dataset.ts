/**
 * Deterministic Team Management reference dataset.
 */
import { Permission, UserRole } from "@/shared/enums";
import type { MemberActivityEntry, MemberStatus, PendingInvitation, RolePermissionMatrixEntry, TeamGroup, TeamMember } from "./types";

const NOW = Date.UTC(2026, 6, 31, 9, 0, 0);

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rnd = mulberry(20260915);
const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rnd() * arr.length)];
const int = (min: number, max: number) => min + Math.floor(rnd() * (max - min + 1));
const iso = (daysAgo: number, hours = 0) => new Date(NOW - daysAgo * 86400000 - hours * 3600000).toISOString();

const firstNames = ["Amara", "Liam", "Mateus", "Sofia", "Kai", "Noor", "Elif", "Diego", "Priya", "Jonas", "Yuki", "Freya", "Omar", "Ines", "Wei", "Grace", "Hugo", "Zara", "Ivan", "Lena", "Theo", "Maya", "Rafael", "Nina", "Sami", "Clara"];
const lastNames = ["Rahman", "Okafor", "Dvorak", "Iyer", "Lindqvist", "Moreau", "Alvarez", "Kovac", "Singh", "Petrova", "Haddad", "Larsson", "Costa", "Nakamura", "Botha", "Muller", "Rossi", "Chen", "Kim", "Silva"];

export const teamGroups: TeamGroup[] = [
  { id: "team-platform", name: "Platform Engineering", description: "Core platform, infra and release engineering.", memberCount: 0 },
  { id: "team-qa", name: "QA & Automation", description: "Test automation and quality assurance.", memberCount: 0 },
  { id: "team-security", name: "Security & Compliance", description: "Application security and compliance.", memberCount: 0 },
  { id: "team-product", name: "Product Engineering", description: "Feature squads across the SaaS console.", memberCount: 0 },
  { id: "team-design", name: "Design & Research", description: "Product design and user research.", memberCount: 0 },
];

const roles: UserRole[] = [UserRole.Owner, UserRole.Admin, UserRole.Maintainer, UserRole.Engineer, UserRole.Developer, UserRole.Auditor, UserRole.Viewer];
const statuses: MemberStatus[] = ["active", "active", "active", "active", "invited", "suspended"];
const titles = ["Senior Engineer", "QA Lead", "Security Analyst", "Product Manager", "Staff Engineer", "Release Manager", "Solutions Architect", "Support Engineer"];

export const teamMembers: TeamMember[] = Array.from({ length: 48 }, (_, i) => {
  const first = firstNames[i % firstNames.length];
  const last = lastNames[(i * 3 + 7) % lastNames.length];
  const name = `${first} ${last}`;
  const role = i === 0 ? UserRole.Owner : pick(roles);
  const status = i < 40 ? pick(statuses) : "invited";
  const memberTeams = Array.from(new Set(Array.from({ length: int(1, 2) }, () => pick(teamGroups)))).slice(0, 2);
  return {
    id: `usr-${String(i + 1).padStart(3, "0")}`,
    name,
    email: `${first.toLowerCase()}.${last.toLowerCase()}@contoso.com`,
    avatarUrl: undefined,
    role,
    teamIds: memberTeams.map((t) => t.id),
    teamNames: memberTeams.map((t) => t.name),
    status,
    title: pick(titles),
    lastActiveAt: status === "invited" ? undefined : iso(int(0, 30), int(0, 20)),
    createdAt: iso(int(60, 720)),
  } satisfies TeamMember;
});

teamGroups.forEach((group) => {
  group.memberCount = teamMembers.filter((m) => m.teamIds.includes(group.id)).length;
});

export const pendingInvitations: PendingInvitation[] = Array.from({ length: 6 }, (_, i) => {
  const first = firstNames[(i * 5 + 2) % firstNames.length];
  const last = lastNames[(i * 7 + 1) % lastNames.length];
  const memberTeams = [pick(teamGroups)];
  return {
    id: `inv-${String(i + 1).padStart(3, "0")}`,
    email: `${first.toLowerCase()}.${last.toLowerCase()}@contoso.com`,
    role: pick(roles.filter((r) => r !== UserRole.Owner)),
    teamIds: memberTeams.map((t) => t.id),
    teamNames: memberTeams.map((t) => t.name),
    invitedBy: `${firstNames[i]} ${lastNames[i]}`,
    invitedAt: iso(int(1, 12)),
    expiresAt: new Date(NOW + int(1, 10) * 86400000).toISOString(),
    status: i === 5 ? "expired" : "pending",
  } satisfies PendingInvitation;
});

const allPermissions = Object.values(Permission);

const rolePermissionDefaults: Record<UserRole, Permission[]> = {
  [UserRole.Owner]: allPermissions,
  [UserRole.Admin]: allPermissions.filter((p) => p !== Permission.ProjectDelete),
  [UserRole.Maintainer]: [
    Permission.ProjectRead,
    Permission.ProjectWrite,
    Permission.ExecutionRun,
    Permission.ExecutionCancel,
    Permission.SecurityRead,
    Permission.SecurityTriage,
    Permission.FixApply,
    Permission.ReportRead,
    Permission.ReportExport,
    Permission.TeamManage,
  ],
  [UserRole.Engineer]: [
    Permission.ProjectRead,
    Permission.ProjectWrite,
    Permission.ExecutionRun,
    Permission.ExecutionCancel,
    Permission.SecurityRead,
    Permission.FixApply,
    Permission.ReportRead,
  ],
  [UserRole.Developer]: [
    Permission.ProjectRead,
    Permission.ProjectWrite,
    Permission.ExecutionRun,
    Permission.SecurityRead,
    Permission.ReportRead,
  ],
  [UserRole.Auditor]: [Permission.ProjectRead, Permission.SecurityRead, Permission.ReportRead, Permission.AuditRead],
  [UserRole.Viewer]: [Permission.ProjectRead, Permission.ReportRead],
};

export const rolePermissionMatrix: RolePermissionMatrixEntry[] = Object.entries(rolePermissionDefaults).map(
  ([role, permissions]) => ({ role: role as UserRole, permissions: [...permissions] }),
);

const actions = ["Signed in", "Updated project settings", "Ran automation suite", "Approved release gate", "Commented on finding", "Exported report", "Changed role assignment", "Reviewed AI patch"];

export const memberActivity: Record<string, MemberActivityEntry[]> = Object.fromEntries(
  teamMembers.map((member) => [
    member.id,
    Array.from({ length: int(3, 8) }, (_, i) => ({
      id: `act-${member.id}-${i}`,
      memberId: member.id,
      action: pick(actions),
      detail: `${pick(actions)} on ${pick(["Contoso Commerce", "Ledger API", "Atlas Console", "FieldOps Mobile"])}`,
      createdAt: iso(int(0, 45), int(0, 20)),
    })),
  ]),
);

/* ---------------------------------------------------------- collaboration */
import type { Attachment, Comment } from "@/shared/types";

const commentBodies = [
  "Please review the updated access scope for this member.",
  "Confirmed onboarding checklist is complete.",
  "Escalated to security for MFA enrollment follow-up.",
  "Role change approved by engineering lead.",
  "Reached out regarding overdue security training.",
];

export const memberComments: Record<string, Comment[]> = Object.fromEntries(
  teamMembers.slice(0, 20).map((member, i) => [
    member.id,
    Array.from({ length: int(0, 3) }, (_, j) => ({
      id: `cmt-${member.id}-${j}`,
      entityType: "team-member",
      entityId: member.id,
      authorId: `usr-${String(((i + j) % teamMembers.length) + 1).padStart(3, "0")}`,
      authorName: pick(firstNames) + " " + pick(lastNames),
      body: pick(commentBodies),
      mentions: [],
      attachmentIds: [],
      resolved: j === 0 && i % 3 === 0,
      createdAt: iso(int(0, 20), int(0, 20)),
      updatedAt: iso(int(0, 20)),
    })),
  ]),
);

const attachmentNames = ["nda-signed.pdf", "id-verification.png", "offer-letter.pdf", "security-training.pdf", "equipment-agreement.pdf"];

export const memberAttachments: Record<string, Attachment[]> = Object.fromEntries(
  teamMembers.slice(0, 15).map((member) => [
    member.id,
    Array.from({ length: int(0, 2) }, (_, j) => ({
      id: `att-${member.id}-${j}`,
      entityType: "team-member",
      entityId: member.id,
      fileName: pick(attachmentNames),
      contentType: "application/pdf",
      sizeBytes: int(20_000, 900_000),
      url: "#",
      uploadedBy: "You",
      createdAt: iso(int(1, 60)),
      updatedAt: iso(int(1, 60)),
    })),
  ]),
);
