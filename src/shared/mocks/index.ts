/**
 * Centralized mock/reference data providers.
 *
 * Volume 1 and Volume 2 datasets are re-exported from here so no module keeps
 * its own duplicate fixtures. When the backend lands, delete this folder and
 * point the service registry at the HTTP adapters — nothing else changes.
 */
import { NotificationType } from "@/shared/enums";
import type { Activity, AuditLog, Label, Notification, Tag } from "@/shared/types";

export * as platformDataset from "@/services/dataset";
export * as automationDataset from "@/services/automation/dataset";

const now = Date.now();
const iso = (minutesAgo: number) => new Date(now - minutesAgo * 60_000).toISOString();

export const sharedTags: Tag[] = [
  { id: "tag-e2e", name: "e2e", usageCount: 128 },
  { id: "tag-regression", name: "regression", usageCount: 96 },
  { id: "tag-smoke", name: "smoke", usageCount: 74 },
  { id: "tag-security", name: "security", usageCount: 61 },
  { id: "tag-performance", name: "performance", usageCount: 39 },
  { id: "tag-flaky", name: "flaky", usageCount: 22 },
];

export const sharedLabels: Label[] = [
  { id: "lbl-blocker", name: "Blocker", color: "critical", description: "Blocks the release" },
  { id: "lbl-release", name: "Release gate", color: "high", scope: "release" },
  { id: "lbl-tech-debt", name: "Tech debt", color: "medium" },
  { id: "lbl-compliance", name: "Compliance", color: "info", scope: "compliance" },
  { id: "lbl-quick-win", name: "Quick win", color: "success" },
];

export const sharedActivities: Activity[] = [
  {
    id: "act-1",
    actor: "Omar Haddad",
    action: "started execution",
    target: "Checkout E2E",
    entityType: "execution",
    entityId: "exec-1042",
    createdAt: iso(4),
  },
  {
    id: "act-2",
    actor: "Nadia Fares",
    action: "triaged finding",
    target: "CVE-2025-3187",
    entityType: "finding",
    entityId: "fnd-3187",
    createdAt: iso(26),
  },
  {
    id: "act-3",
    actor: "AI Assistant",
    action: "generated patch for",
    target: "auth/session.ts",
    entityType: "patch",
    entityId: "pat-88",
    createdAt: iso(52),
  },
  {
    id: "act-4",
    actor: "Leila Mansour",
    action: "published report",
    target: "Q3 Release Readiness",
    entityType: "report",
    entityId: "rep-19",
    createdAt: iso(180),
  },
];

export const sharedNotifications: Notification[] = [
  {
    id: "ntf-1",
    type: NotificationType.Error,
    title: "Execution failed",
    body: "Checkout E2E failed on staging with 3 failing cases.",
    read: false,
    actorName: "Scheduler",
    entityType: "execution",
    entityId: "exec-1042",
    href: "/automation",
    createdAt: iso(6),
    updatedAt: iso(6),
  },
  {
    id: "ntf-2",
    type: NotificationType.Warning,
    title: "New critical finding",
    body: "Dependency confusion risk detected in atlas-api.",
    read: false,
    entityType: "finding",
    href: "/security",
    createdAt: iso(48),
    updatedAt: iso(48),
  },
  {
    id: "ntf-3",
    type: NotificationType.Success,
    title: "Patch approved",
    body: "AI remediation for session fixation merged to main.",
    read: true,
    entityType: "patch",
    href: "/fix-center",
    createdAt: iso(320),
    updatedAt: iso(320),
  },
];

export const sharedAuditLogs: AuditLog[] = [
  {
    id: "aud-1",
    actorId: "usr-1",
    actorName: "Omar Haddad",
    action: "execution.start",
    entityType: "execution",
    entityId: "exec-1042",
    ipAddress: "10.4.11.8",
    outcome: "success",
    createdAt: iso(4),
  },
  {
    id: "aud-2",
    actorId: "usr-4",
    actorName: "Leila Mansour",
    action: "settings.update",
    entityType: "workspace",
    entityId: "wsp-1",
    ipAddress: "10.4.11.32",
    outcome: "success",
    createdAt: iso(140),
  },
  {
    id: "aud-3",
    actorId: "usr-9",
    actorName: "Service Account",
    action: "integration.connect",
    entityType: "integration",
    entityId: "int-github",
    outcome: "failure",
    metadata: { reason: "token_expired" },
    createdAt: iso(400),
  },
];
