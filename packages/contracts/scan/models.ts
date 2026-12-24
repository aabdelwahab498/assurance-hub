/** Scan module — generic Scan aggregate unifying security scans and SEO audits. */
import type { AuditableEntity, ExecutionStatus, ID, ISODateString, ReportLanguage, Severity } from "../common";
import type {
  CoverageOutcome,
  SandboxIsolationMode,
  ScanArtifactKind,
  ScanEngineKind,
  ScanExecutionMode,
  ScanKind,
  ScanProfileKind,
  ScanScope,
  ScanTargetType,
} from "./enums";

export interface ScanAuthorizationAttestation {
  authorizedBy: string;
  scopeStatement: string;
  allowedHosts: string[];
  allowedPaths: string[];
  confirmedAt: ISODateString;
  expiresAt?: ISODateString;
  referenceTicket?: string;
}

export interface CoverageEntry {
  checkId: string;
  domain: string;
  target: string;
  outcome: CoverageOutcome;
  source: "machine-observed" | "adapter-reported";
  detail?: string;
  durationMs?: number;
}

export interface ScanCoverageSummary {
  complete: boolean;
  totalChecks: number;
  executedChecks: number;
  skippedChecks: number;
  gaps: string[];
  entries: CoverageEntry[];
}

export interface ScanTarget {
  id: ID;
  type: ScanTargetType;
  label: string;
  identifier: string;
}

export interface ScanLogLine {
  at: ISODateString;
  level: "debug" | "info" | "warn" | "error";
  source: string;
  message: string;
}

export interface ScanArtifact {
  id: ID;
  name: string;
  kind: ScanArtifactKind;
  sizeBytes: number;
  url: string;
}

/** Configuration shared by every scan kind; kind-specific knobs live under `securityConfig`/`seoConfig`. */
export interface ScanConfig {
  profile: ScanProfileKind;
  scope?: ScanScope;
  maxDurationMinutes?: number;
  concurrency?: number;
  maxPages?: number;
  includeSubdomains?: boolean;
  respectRobots?: boolean;
  authenticated?: boolean;
  engines?: string[];
  domains?: string[];
  categories?: string[];
  engine?: ScanEngineKind;
  executionMode?: ScanExecutionMode;
  isolationMode?: SandboxIsolationMode;
  reportLanguage?: ReportLanguage;
  authorization?: ScanAuthorizationAttestation;
  baselineScanId?: ID;
  reverifyFindingIds?: ID[];
  maxRequestsPerMinute?: number;
}

export interface ScanResultsSummary {
  findings: Record<Severity, number>;
  pagesCrawled?: number;
  pagesTotal?: number;
  requestsSent?: number;
  scores?: Record<string, number>;
}

/** Generic Scan aggregate; `kind` discriminates SecOps scans from SEO audits. */
export interface Scan extends AuditableEntity {
  kind: ScanKind;
  name: string;
  environment: string;
  targets: ScanTarget[];
  config: ScanConfig;
  status: ExecutionStatus;
  progress: number;
  currentPhase: string;
  triggeredBy: string;
  startedAt?: ISODateString;
  finishedAt?: ISODateString;
  durationMs: number;
  results: ScanResultsSummary;
  artifacts: ScanArtifact[];
  tags: string[];
  saved: boolean;
  engine?: ScanEngineKind;
  executionMode?: ScanExecutionMode;
  baselineScanId?: ID;
  coverage?: ScanCoverageSummary;
}

export interface ScanProfile {
  id: ID;
  name: string;
  description: string;
  kind: ScanProfileKind;
  scanKind: ScanKind;
  maxDurationMinutes: number;
  concurrency: number;
  authenticated: boolean;
  enabled: boolean;
}

export interface ScanComparison {
  baseline: Scan;
  candidate: Scan;
  resultDeltas: Record<string, number>;
  newFindingsCount: number;
  resolvedFindingsCount: number;
  unchangedCount: number;
}
