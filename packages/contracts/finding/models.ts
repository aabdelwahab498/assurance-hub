/** Finding module — unified cross-domain finding abstraction. */
import type {
  AuditableEntity,
  ID,
  ISODateString,
  IssueStatus,
  Priority,
  RiskLevel,
  Severity,
} from "../common";
import type { ExploitMaturity, FindingKind, FindingSource, SuppressionScope, TriageDecision } from "./enums";

export interface FindingReference {
  label: string;
  url: string;
}

export interface FindingOwnership {
  ownerId?: ID;
  ownerName?: string;
  team?: string;
  assignedAt?: ISODateString;
}

export interface FindingLocation {
  projectId: ID;
  projectName: string;
  assetId?: ID;
  assetName?: string;
  file?: string;
  line?: number;
  url?: string;
  environment?: string;
}

/** Unified finding shape composed by security, quality, SEO and AI sources. */
export interface Finding extends AuditableEntity {
  key: string;
  source: FindingSource;
  kind: FindingKind;
  title: string;
  description: string;
  category: string;
  severity: Severity;
  priority: Priority;
  riskLevel: RiskLevel;
  status: IssueStatus;
  confidence: number;
  autoFixable: boolean;
  fixConfidence: number;
  location: FindingLocation;
  ownership: FindingOwnership;
  tags: string[];
  cwe?: string;
  owasp?: string;
  cvssScore?: number;
  epss?: number;
  exploitMaturity?: ExploitMaturity;
  occurrences: number;
  ageDays: number;
  firstSeenAt: ISODateString;
  lastSeenAt: ISODateString;
  resolvedAt?: ISODateString;
  references: FindingReference[];
  debtMinutes?: number;
  favorite: boolean;
  engine?: string;
  fingerprint?: string;
  scanId?: ID;
  verificationState?: "unverified" | "pending" | "passed" | "failed" | "needs-review";
  counterevidence?: string;
  pocSummary?: string;
  lastVerifiedAt?: ISODateString;
}

export interface FindingVerificationSnapshot {
  findingId: ID;
  baselineScanId?: ID;
  reverifyScanId: ID;
  outcome: "passed" | "failed" | "needs-review";
  beforeSummary: string;
  afterSummary: string;
  verifiedAt: ISODateString;
}

export interface FindingTriage {
  findingId: ID;
  decision: TriageDecision;
  decidedBy: string;
  decidedAt: ISODateString;
  reason?: string;
  duplicateOfId?: ID;
}

export interface FindingSuppression extends AuditableEntity {
  findingId: ID;
  scope: SuppressionScope;
  reason: string;
  requestedBy: string;
  approver?: string;
  expiresAt?: ISODateString;
  active: boolean;
}

export interface FindingDuplicateGroup {
  id: ID;
  primaryFindingId: ID;
  memberFindingIds: ID[];
  similarity: number;
  detectedAt: ISODateString;
}

export interface FindingTimelineEvent {
  id: ID;
  findingId: ID;
  at: ISODateString;
  actor: string;
  kind:
    | "detected"
    | "triaged"
    | "assigned"
    | "suppressed"
    | "fix-proposed"
    | "verified"
    | "resolved"
    | "reopened"
    | "comment";
  summary: string;
}

export interface FindingFacets {
  sources: { value: FindingSource; count: number }[];
  kinds: { value: FindingKind; count: number }[];
  severities: { value: Severity; count: number }[];
  statuses: { value: IssueStatus; count: number }[];
  projects: { value: string; count: number }[];
  owners: { value: string; count: number }[];
}

export interface SavedFindingView {
  id: ID;
  name: string;
  description?: string;
  shared: boolean;
  createdBy: string;
}
