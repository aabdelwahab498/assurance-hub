/**
 * Canonical platform domain models.
 * Interfaces only — no runtime code, no business logic.
 * Every future module (Security, Quality, AI, Reports, Compliance) reuses these.
 */
import type {
  ApprovalStatus,
  BrowserType,
  DeviceType,
  EnvironmentType,
  ExecutionResult,
  ExecutionStatus,
  ExportFormat,
  IntegrationCategory,
  IssueStatus,
  NotificationType,
  Permission,
  PlatformType,
  Priority,
  ReportType,
  RiskLevel,
  Severity,
  ThemeMode,
  TriggerType,
  UserRole,
} from "@/shared/enums";
import type { AuditableEntity, ID, ISODateString, TrendDirection } from "./core";

/* ---------------------------------------------------------------- identity */

export interface Organization extends AuditableEntity {
  name: string;
  slug: string;
  plan: "trial" | "team" | "business" | "enterprise";
  seats: number;
  seatsUsed: number;
  region: string;
  ssoEnabled: boolean;
}

export interface Workspace extends AuditableEntity {
  organizationId: ID;
  name: string;
  slug: string;
  description?: string;
  projectIds: ID[];
}

export interface Team extends AuditableEntity {
  workspaceId: ID;
  name: string;
  description?: string;
  memberIds: ID[];
  leadId?: ID;
}

export interface User extends AuditableEntity {
  name: string;
  email: string;
  role: UserRole;
  title?: string;
  avatarUrl?: string;
  status: "active" | "invited" | "suspended";
  lastActiveAt?: ISODateString;
  teamIds: ID[];
  permissions: Permission[];
}

/* ----------------------------------------------------------------- project */

export interface Repository extends AuditableEntity {
  projectId: ID;
  provider: "github" | "gitlab" | "azure-devops" | "bitbucket";
  name: string;
  url: string;
  defaultBranch: string;
  visibility: "private" | "internal" | "public";
  languages: { name: string; percentage: number }[];
}

export interface RepositoryBranch {
  id: ID;
  repositoryId: ID;
  name: string;
  protected: boolean;
  lastCommitSha: string;
  lastCommitAt: ISODateString;
  aheadBy: number;
  behindBy: number;
}

export interface Environment extends AuditableEntity {
  projectId: ID;
  name: string;
  type: EnvironmentType;
  platform: PlatformType;
  baseUrl: string;
  region?: string;
  health: "healthy" | "degraded" | "offline";
  variables: Record<string, string>;
  secretKeys: string[];
}

export interface Project extends AuditableEntity {
  name: string;
  key: string;
  description: string;
  workspaceId: ID;
  repositoryId?: ID;
  environmentIds: ID[];
  platform: PlatformType;
  tags: string[];
  ownerId?: ID;
  qualityScore: number;
  securityScore: number;
  coverage: number;
  riskLevel: RiskLevel;
  openFindings: Record<Severity, number>;
  status: "active" | "archived" | "scanning";
}

/* --------------------------------------------------------------- execution */

export interface ExecutionStep {
  id: ID;
  executionId: ID;
  order: number;
  name: string;
  status: ExecutionStatus;
  result?: ExecutionResult;
  startedAt?: ISODateString;
  durationMs?: number;
  message?: string;
  screenshotArtifactId?: ID;
}

export interface Execution extends AuditableEntity {
  projectId: ID;
  suiteId?: ID;
  environmentId: ID;
  trigger: TriggerType;
  triggeredBy: string;
  status: ExecutionStatus;
  result?: ExecutionResult;
  branch: string;
  commitSha?: string;
  startedAt?: ISODateString;
  finishedAt?: ISODateString;
  durationMs: number;
  totals: { total: number; passed: number; failed: number; skipped: number; flaky: number };
  artifactIds: ID[];
}

export interface TestSuite extends AuditableEntity {
  projectId: ID;
  name: string;
  key: string;
  description: string;
  priority: Priority;
  platform: PlatformType;
  caseIds: ID[];
  tags: string[];
  ownerId?: ID;
  status: "active" | "draft" | "archived" | "deprecated";
  successRate: number;
  averageDurationMs: number;
}

export interface TestCase extends AuditableEntity {
  suiteId: ID;
  key: string;
  title: string;
  description: string;
  priority: Priority;
  automationStatus: "automated" | "semi-automated" | "manual" | "not-automated";
  ownerId?: ID;
  tags: string[];
  lastResult?: ExecutionResult;
  estimatedDurationMs: number;
  flaky: boolean;
}

export interface Schedule extends AuditableEntity {
  projectId: ID;
  name: string;
  cron: string;
  timezone: string;
  targetSuiteIds: ID[];
  environmentId: ID;
  enabled: boolean;
  nextRunAt?: ISODateString;
  lastRunAt?: ISODateString;
}

export interface Browser {
  id: ID;
  type: BrowserType;
  version: string;
  platform: string;
  headless: boolean;
  available: boolean;
}

export interface Device {
  id: ID;
  name: string;
  type: DeviceType;
  os: string;
  osVersion: string;
  resolution: string;
  status: "available" | "busy" | "offline";
}

/* --------------------------------------------------------------- artifacts */

export interface Artifact extends AuditableEntity {
  executionId?: ID;
  name: string;
  kind: "screenshot" | "video" | "trace" | "log" | "har" | "report" | "coverage" | "archive";
  contentType: string;
  sizeBytes: number;
  url: string;
  retentionDays: number;
}

export interface Attachment extends AuditableEntity {
  entityType: string;
  entityId: ID;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  url: string;
  uploadedBy: string;
}

/* ----------------------------------------------------------------- reports */

export interface Report extends AuditableEntity {
  projectId?: ID;
  name: string;
  type: ReportType;
  period: { from: ISODateString; to: ISODateString };
  format: ExportFormat;
  status: "queued" | "generating" | "ready" | "failed";
  sizeBytes?: number;
  url?: string;
  generatedBy: string;
}

/* --------------------------------------------------- collaboration & audit */

export interface Notification extends AuditableEntity {
  type: NotificationType;
  title: string;
  body: string;
  read: boolean;
  actorName?: string;
  entityType?: string;
  entityId?: ID;
  href?: string;
}

export interface Activity {
  id: ID;
  actor: string;
  action: string;
  target: string;
  entityType: string;
  entityId?: ID;
  createdAt: ISODateString;
}

export interface AuditLog {
  id: ID;
  actorId: ID;
  actorName: string;
  action: string;
  entityType: string;
  entityId?: ID;
  ipAddress?: string;
  userAgent?: string;
  outcome: "success" | "failure";
  metadata?: Record<string, unknown>;
  createdAt: ISODateString;
}

export interface Comment extends AuditableEntity {
  entityType: string;
  entityId: ID;
  authorId: ID;
  authorName: string;
  authorAvatarUrl?: string;
  body: string;
  mentions: ID[];
  attachmentIds: ID[];
  resolved: boolean;
  parentId?: ID;
}

export interface Tag {
  id: ID;
  name: string;
  color?: string;
  usageCount?: number;
}

export interface Label {
  id: ID;
  name: string;
  description?: string;
  color: string;
  scope?: string;
}

export interface Issue extends AuditableEntity {
  projectId: ID;
  key: string;
  title: string;
  description: string;
  status: IssueStatus;
  severity: Severity;
  priority: Priority;
  assigneeId?: ID;
  reporterId?: ID;
  labels: string[];
  dueAt?: ISODateString;
  externalUrl?: string;
}

/* ----------------------------------------------- security / AI foundations */

export interface Rule {
  id: ID;
  code: string;
  name: string;
  description: string;
  category: string;
  severity: Severity;
  enabled: boolean;
  standards: string[];
}

export interface Finding extends AuditableEntity {
  projectId: ID;
  ruleId: ID;
  title: string;
  description: string;
  severity: Severity;
  riskLevel: RiskLevel;
  status: IssueStatus;
  filePath?: string;
  line?: number;
  cwe?: string;
  cve?: string;
  cvssScore?: number;
  firstSeenAt: ISODateString;
  lastSeenAt: ISODateString;
  assigneeId?: ID;
}

export interface Recommendation {
  id: ID;
  findingId?: ID;
  title: string;
  rationale: string;
  confidence: number;
  effort: "trivial" | "low" | "medium" | "high";
  impact: "low" | "medium" | "high" | "critical";
  createdAt: ISODateString;
}

export interface Patch extends AuditableEntity {
  findingId: ID;
  recommendationId?: ID;
  filePath: string;
  diff: string;
  approvalStatus: ApprovalStatus;
  appliedAt?: ISODateString;
  authoredBy: "ai" | "human";
  testsPassed?: boolean;
}

/* ------------------------------------------------------------ integrations */

export interface Integration extends AuditableEntity {
  name: string;
  provider: string;
  category: IntegrationCategory;
  connected: boolean;
  accountLabel?: string;
  scopes: string[];
  lastSyncAt?: ISODateString;
  health: "healthy" | "degraded" | "error";
}

export interface Webhook extends AuditableEntity {
  integrationId?: ID;
  url: string;
  events: string[];
  active: boolean;
  secretMasked: string;
  lastDeliveryAt?: ISODateString;
  lastStatusCode?: number;
}

/* --------------------------------------------------------------- analytics */

export interface MetricCardModel {
  id: ID;
  label: string;
  value: number;
  unit?: "count" | "percent" | "score" | "ms" | "bytes";
  delta?: number;
  trend?: TrendDirection;
  intent?: "default" | "success" | "warning" | "danger";
  helpText?: string;
}

export interface UserPreferences {
  theme: ThemeMode;
  density: "comfortable" | "compact";
  defaultWorkspaceId?: ID;
  emailDigest: boolean;
  language: string;
}
