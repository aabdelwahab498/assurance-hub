/** Security Operations Center — domain models. */
import type {
  ApprovalStatus,
  AuditableEntity,
  EnvironmentType,
  ExecutionStatus,
  ID,
  ISODateString,
  IssueStatus,
  ReportLanguage,
  RiskLevel,
  Severity,
  TimeSeriesPoint,
} from "../common";
import type {
  AssetType,
  ComplianceStandard,
  EvidenceKind,
  ExposureLevel,
  PolicyEnforcement,
  ScanProfileKind,
  SecurityDomain,
  SurfaceKind,
  VerificationState,
  VulnRevealerMode,
} from "./enums";

export interface SecurityAsset extends AuditableEntity {
  name: string;
  type: AssetType;
  identifier: string;
  projectId: ID;
  projectName: string;
  environment: EnvironmentType;
  owner: string;
  team: string;
  exposure: ExposureLevel;
  riskLevel: RiskLevel;
  riskScore: number;
  findings: Record<Severity, number>;
  technologies: string[];
  tags: string[];
  status: "active" | "monitored" | "decommissioned" | "unscanned";
  lastScannedAt?: ISODateString;
}

export interface SurfaceEntry extends AuditableEntity {
  kind: SurfaceKind;
  value: string;
  assetId: ID;
  assetName: string;
  detail: string;
  exposure: ExposureLevel;
  riskLevel: RiskLevel;
  discoveredAt: ISODateString;
  verifiedAt?: ISODateString;
  expiresAt?: ISODateString;
  status: "active" | "changed" | "retired";
  source: "passive-dns" | "port-scan" | "crawler" | "cloud-inventory" | "manual";
}

export interface ScanTarget {
  assetId: ID;
  assetName: string;
  type: AssetType;
}

export interface ScanLogLine {
  ts: ISODateString;
  level: "debug" | "info" | "warn" | "error";
  source: string;
  message: string;
}

export interface ScanArtifact {
  id: ID;
  name: string;
  kind: "sarif" | "har" | "screenshot" | "log" | "sbom" | "report" | "html" | "markdown" | "csv" | "coverage";
  sizeBytes: number;
  url: string;
}

export interface ScanAuthorizationScope {
  authorizedBy: string;
  scopeStatement: string;
  allowedHosts: string[];
  allowedPaths: string[];
  confirmedAt: ISODateString;
  referenceTicket?: string;
}

export interface SecurityScanCoverageSummary {
  complete: boolean;
  executedChecks: number;
  totalChecks: number;
  skippedChecks: number;
  gaps: string[];
}

export interface SecurityScan extends AuditableEntity {
  name: string;
  profile: ScanProfileKind;
  engines: string[];
  domains: SecurityDomain[];
  targets: ScanTarget[];
  status: ExecutionStatus;
  progress: number;
  currentPhase: string;
  triggeredBy: string;
  startedAt?: ISODateString;
  finishedAt?: ISODateString;
  durationMs: number;
  requestsSent: number;
  findings: Record<Severity, number>;
  artifacts: ScanArtifact[];
  engine?: string;
  executionMode?: VulnRevealerMode;
  isolationMode?: "restricted-subprocess" | "docker-sandbox";
  reportLanguage?: ReportLanguage;
  baselineScanId?: ID;
  authorization?: ScanAuthorizationScope;
  coverageSummary?: SecurityScanCoverageSummary;
}

export interface ScanProfile {
  id: ID;
  name: string;
  description: string;
  kind: ScanProfileKind;
  domains: SecurityDomain[];
  maxDurationMinutes: number;
  concurrency: number;
  authenticated: boolean;
  enabled: boolean;
}

export interface AttackPathNode {
  id: ID;
  order: number;
  label: string;
  detail: string;
  technique?: string;
}

export interface VulnerabilityHistoryEntry {
  id: ID;
  at: ISODateString;
  actor: string;
  action: string;
  detail?: string;
}

export interface VulnerabilityReference {
  label: string;
  url: string;
}

export interface ImpactAssessment {
  business: string;
  technical: string;
  affectedUsers: number;
  dataAtRisk: string;
  likelihood: "rare" | "unlikely" | "possible" | "likely" | "almost-certain";
}

export interface RemediationGuidance {
  rootCause: string;
  recommendedFix: string;
  manualSteps: string[];
  developerNotes: string;
  verification: { id: ID; label: string; done: boolean }[];
  effort: "trivial" | "low" | "medium" | "high";
  patchDiff?: string;
}

export interface Vulnerability extends AuditableEntity {
  key: string;
  title: string;
  description: string;
  domain: SecurityDomain;
  category: string;
  severity: Severity;
  riskLevel: RiskLevel;
  status: IssueStatus;
  cvssScore: number;
  cvssVector: string;
  epss: number;
  cwe: string;
  cweTitle: string;
  owasp: string;
  mitre: string;
  projectId: ID;
  projectName: string;
  assetId: ID;
  assetName: string;
  environment: EnvironmentType;
  location: string;
  assignee?: string;
  reporter: string;
  firstSeenAt: ISODateString;
  lastSeenAt: ISODateString;
  resolvedAt?: ISODateString;
  falsePositive: boolean;
  exploitMaturity: "unproven" | "proof-of-concept" | "functional" | "weaponized";
  evidenceIds: ID[];
  relatedIds: ID[];
  tags: string[];
  attackPath: AttackPathNode[];
  references: VulnerabilityReference[];
  history: VulnerabilityHistoryEntry[];
  remediation: RemediationGuidance;
  impact: ImpactAssessment;
  technicalDetails: string;
  engine?: string;
  fingerprint?: string;
  scanId?: ID;
  confidence?: "high" | "medium" | "low";
  counterevidence?: string;
  pocSummary?: string;
  verificationState?: VerificationState;
  lastVerifiedAt?: ISODateString;
}

export interface Evidence extends AuditableEntity {
  findingId: ID;
  findingKey: string;
  kind: EvidenceKind;
  title: string;
  contentType: string;
  content: string;
  sizeBytes: number;
  capturedAt: ISODateString;
  redacted: boolean;
}

export interface RemediationTask extends AuditableEntity {
  findingId: ID;
  findingKey: string;
  title: string;
  severity: Severity;
  status: IssueStatus;
  assignee?: string;
  effort: RemediationGuidance["effort"];
  dueAt?: ISODateString;
  progress: number;
  slaBreached: boolean;
  checklist: { id: ID; label: string; done: boolean }[];
}

export interface SecurityException extends AuditableEntity {
  findingId: ID;
  findingKey: string;
  title: string;
  severity: Severity;
  reason: string;
  justification: string;
  requestedBy: string;
  approver: string;
  status: ApprovalStatus;
  expiresAt: ISODateString;
  compensatingControls: string[];
  auditTrail: VulnerabilityHistoryEntry[];
}

export interface ComplianceFramework {
  id: ID;
  standard: ComplianceStandard;
  name: string;
  version: string;
  description: string;
  coverage: number;
  controlsTotal: number;
  controlsPassed: number;
  controlsFailed: number;
  controlsPartial: number;
  status: "compliant" | "at-risk" | "non-compliant";
  lastAssessedAt: ISODateString;
}

export interface ComplianceControl {
  id: ID;
  frameworkId: ID;
  code: string;
  title: string;
  description: string;
  status: "passed" | "failed" | "partial" | "not-applicable";
  severity: Severity;
  findingKeys: string[];
  owner: string;
}

export interface SecurityPolicy extends AuditableEntity {
  name: string;
  description: string;
  domain: SecurityDomain;
  enforcement: PolicyEnforcement;
  severity: Severity;
  standards: ComplianceStandard[];
  enabled: boolean;
  appliesTo: string[];
  violations: number;
}

export interface SecurityCheck {
  id: ID;
  code: string;
  name: string;
  description: string;
  domain: SecurityDomain;
  category: string;
  severity: Severity;
  owasp?: string;
  cwe?: string;
  enabled: boolean;
  findings: number;
  coverage: number;
  lastRunAt?: ISODateString;
}

export interface DependencyPackage extends AuditableEntity {
  name: string;
  ecosystem: "npm" | "nuget" | "pypi" | "maven" | "go" | "cargo";
  currentVersion: string;
  latestVersion: string;
  license: string;
  licenseRisk: RiskLevel;
  direct: boolean;
  outdated: boolean;
  projectName: string;
  cves: { id: string; severity: Severity; cvss: number; fixedIn?: string }[];
}

export interface SecretFinding extends AuditableEntity {
  kind: "api-key" | "jwt-secret" | "private-key" | "password" | "token" | "certificate" | "env-var";
  detector: string;
  filePath: string;
  line: number;
  maskedValue: string;
  entropy: number;
  severity: Severity;
  status: IssueStatus;
  verified: boolean;
  repository: string;
  commitSha: string;
  author: string;
}

export interface ConfigurationCheck {
  id: ID;
  group: "headers" | "https" | "tls" | "cookies" | "cors" | "csp" | "hsts" | "referrer" | "permissions";
  name: string;
  target: string;
  expected: string;
  actual: string;
  status: "pass" | "fail" | "warn";
  severity: Severity;
  guidance: string;
}

export interface CloudResourceFinding extends AuditableEntity {
  provider: "aws" | "azure" | "gcp";
  service: "iam" | "storage" | "secrets" | "networking" | "identity" | "compute";
  resourceName: string;
  region: string;
  accountLabel: string;
  severity: Severity;
  status: IssueStatus;
  benchmark: string;
  title: string;
}

export interface ContainerFinding extends AuditableEntity {
  surface: "docker" | "image" | "compose" | "kubernetes" | "helm" | "registry";
  imageName: string;
  imageTag: string;
  registry: string;
  digest: string;
  baseImage: string;
  severity: Severity;
  status: IssueStatus;
  title: string;
  layer: string;
}

export interface SecurityReportDefinition extends AuditableEntity {
  name: string;
  kind: "executive" | "technical" | "compliance" | "owasp" | "cwe" | "cvss" | "asset";
  format: string;
  period: { from: ISODateString; to: ISODateString };
  status: "queued" | "generating" | "ready" | "failed";
  sizeBytes?: number;
  generatedBy: string;
  language?: ReportLanguage;
  direction?: "rtl" | "ltr";
  scanId?: ID;
  engine?: string;
}

export interface RiskMatrixCell {
  likelihood: string;
  impact: string;
  severity: Severity;
}

export interface SeverityRule {
  id: ID;
  name: string;
  condition: string;
  resultSeverity: Severity;
  enabled: boolean;
}

export interface SecurityOverview {
  riskTrend: TimeSeriesPoint[];
  owaspCategories: { category: string; label: string; count: number }[];
  cvssDistribution: { bucket: string; count: number }[];
  topVulnerableProjects: {
    projectId: ID;
    projectName: string;
    score: number;
    findings: Record<Severity, number>;
  }[];
  timeline: {
    id: ID;
    title: string;
    detail: string;
    at: ISODateString;
    severity: Severity;
  }[];
  activities: { id: ID; actor: string; action: string; target: string; createdAt: ISODateString }[];
  lastScanAt: ISODateString;
}
