/**
 * Security Operations Center — domain models and service contracts.
 *
 * INTERFACES ONLY. No implementation, no business logic, no transport.
 * Every model composes the Volume 2.5 shared primitives (`@/shared/types`,
 * `@/shared/enums`) so an ASP.NET Core API can satisfy these verbatim.
 */
import type {
  ApprovalStatus,
  EnvironmentType,
  ExecutionStatus,
  ExportFormat,
  IssueStatus,
  ReportLanguage,
  RiskLevel,
  Severity,
} from "@/shared/enums";
import type {
  AuditableEntity,
  ID,
  ISODateString,
  MetricCardModel,
  Paginated,
  QueryParams,
  TimeSeriesPoint,
} from "@/shared/types";

/* ------------------------------------------------------------------ enums */

export const SecurityDomain = {
  Web: "web",
  Api: "api",
  Authentication: "authentication",
  Authorization: "authorization",
  Dependency: "dependency",
  Secrets: "secrets",
  Configuration: "configuration",
  Cloud: "cloud",
  Container: "container",
  Network: "network",
} as const;
export type SecurityDomain = (typeof SecurityDomain)[keyof typeof SecurityDomain];

export const AssetType = {
  Project: "project",
  Repository: "repository",
  Domain: "domain",
  Subdomain: "subdomain",
  Server: "server",
  Container: "container",
  CloudResource: "cloud-resource",
  Api: "api",
  Application: "application",
  MobileApp: "mobile-app",
  DesktopApp: "desktop-app",
} as const;
export type AssetType = (typeof AssetType)[keyof typeof AssetType];

export const ExposureLevel = {
  Public: "public",
  Partner: "partner",
  Internal: "internal",
  Private: "private",
} as const;
export type ExposureLevel = (typeof ExposureLevel)[keyof typeof ExposureLevel];

export const SurfaceKind = {
  Domain: "domain",
  Subdomain: "subdomain",
  Port: "port",
  Service: "service",
  Certificate: "certificate",
  Dns: "dns",
  Technology: "technology",
} as const;
export type SurfaceKind = (typeof SurfaceKind)[keyof typeof SurfaceKind];

export const ScanProfileKind = {
  Quick: "quick",
  Full: "full",
  Scheduled: "scheduled",
  Custom: "custom",
} as const;
export type ScanProfileKind = (typeof ScanProfileKind)[keyof typeof ScanProfileKind];

export const EvidenceKind = {
  HttpRequest: "http-request",
  HttpResponse: "http-response",
  Headers: "headers",
  Payload: "payload",
  Screenshot: "screenshot",
  Log: "log",
  StackTrace: "stack-trace",
  File: "file",
} as const;
export type EvidenceKind = (typeof EvidenceKind)[keyof typeof EvidenceKind];

export const ComplianceStandard = {
  Owasp: "owasp",
  Cwe: "cwe",
  Cvss: "cvss",
  Mitre: "mitre",
  Nist: "nist",
  Iso27001: "iso-27001",
  Soc2: "soc-2",
  PciDss: "pci-dss",
  Gdpr: "gdpr",
} as const;
export type ComplianceStandard = (typeof ComplianceStandard)[keyof typeof ComplianceStandard];

export const PolicyEnforcement = {
  Block: "block",
  Warn: "warn",
  Monitor: "monitor",
} as const;
export type PolicyEnforcement = (typeof PolicyEnforcement)[keyof typeof PolicyEnforcement];

export const VulnRevealerMode = {
  StaticCode: "static-code",
  PassiveWebApi: "passive-web-api",
  HybridSafe: "hybrid-safe",
  Reverify: "reverify",
} as const;
export type VulnRevealerMode = (typeof VulnRevealerMode)[keyof typeof VulnRevealerMode];

export const VerificationState = {
  Unverified: "unverified",
  Pending: "pending",
  Passed: "passed",
  Failed: "failed",
  NeedsReview: "needs-review",
} as const;
export type VerificationState = (typeof VerificationState)[keyof typeof VerificationState];

/* ----------------------------------------------------------------- models */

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
  format: ExportFormat;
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
  metrics: MetricCardModel[];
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

/* --------------------------------------------------------------- contracts */

export interface SecurityDashboardService {
  getOverview(range?: "7d" | "30d" | "90d"): Promise<SecurityOverview>;
}

export interface AssetService {
  list(params?: QueryParams): Promise<Paginated<SecurityAsset>>;
  getById(id: ID): Promise<SecurityAsset>;
  summaryByType(): Promise<{ type: AssetType; count: number; atRisk: number }[]>;
  export(params: QueryParams, format: ExportFormat): Promise<Blob>;
}

export interface AttackSurfaceService {
  list(params?: QueryParams): Promise<Paginated<SurfaceEntry>>;
  summary(): Promise<{ kind: SurfaceKind; count: number; exposedCount: number }[]>;
  discoveryTimeline(): Promise<{ date: ISODateString; discovered: number; retired: number }[]>;
}

export interface ScanService {
  list(params?: QueryParams): Promise<Paginated<SecurityScan>>;
  getById(id: ID): Promise<SecurityScan>;
  queue(): Promise<SecurityScan[]>;
  logs(scanId: ID): Promise<ScanLogLine[]>;
  profiles(): Promise<ScanProfile[]>;
  create(input: {
    name: string;
    profile: ScanProfileKind;
    domains: SecurityDomain[];
    targetIds: ID[];
    schedule?: string;
    engine?: string;
    executionMode?: VulnRevealerMode;
    isolationMode?: "restricted-subprocess" | "docker-sandbox";
    targetInputs?: { label: string; type: AssetType; identifier: string }[];
    reportLanguage?: ReportLanguage;
    authorization?: ScanAuthorizationScope;
  }): Promise<SecurityScan>;
  reverify?(input: {
    findingId: ID;
    baselineScanId?: ID;
    targetIdentifier?: string;
    authorization: ScanAuthorizationScope;
    reportLanguage?: ReportLanguage;
    notes?: string;
  }): Promise<SecurityScan>;
  cancel(id: ID): Promise<void>;
}

/** One contract shape shared by every domain-specific security surface. */
export interface DomainSecurityService {
  domain: SecurityDomain;
  checks(): Promise<SecurityCheck[]>;
  findings(params?: QueryParams): Promise<Paginated<Vulnerability>>;
  coverage(): Promise<{ label: string; value: number }[]>;
}

export interface WebSecurityService extends DomainSecurityService {
  owaspBreakdown(): Promise<{ category: string; label: string; count: number }[]>;
}

export interface ApiSecurityService extends DomainSecurityService {
  specs(): Promise<{ id: ID; name: string; kind: "rest" | "graphql" | "grpc" | "swagger" | "openapi"; endpoints: number; covered: number; issues: number }[]>;
}

export interface AuthenticationSecurityService extends DomainSecurityService {}
export interface AuthorizationSecurityService extends DomainSecurityService {}
export interface NetworkSecurityService extends DomainSecurityService {}

export interface DependencySecurityService extends DomainSecurityService {
  packages(params?: QueryParams): Promise<Paginated<DependencyPackage>>;
  licenseSummary(): Promise<{ license: string; count: number; risk: RiskLevel }[]>;
}

export interface SecretScannerService extends DomainSecurityService {
  secrets(params?: QueryParams): Promise<Paginated<SecretFinding>>;
}

export interface ConfigurationService extends DomainSecurityService {
  configurationChecks(target?: string): Promise<ConfigurationCheck[]>;
  targets(): Promise<string[]>;
}

export interface CloudSecurityService extends DomainSecurityService {
  resources(params?: QueryParams): Promise<Paginated<CloudResourceFinding>>;
  providerSummary(): Promise<{ provider: "aws" | "azure" | "gcp"; accounts: number; findings: Record<Severity, number> }[]>;
}

export interface ContainerSecurityService extends DomainSecurityService {
  images(params?: QueryParams): Promise<Paginated<ContainerFinding>>;
  surfaceSummary(): Promise<{ surface: ContainerFinding["surface"]; count: number; critical: number }[]>;
}

export interface ComplianceService {
  frameworks(): Promise<ComplianceFramework[]>;
  controls(frameworkId: ID): Promise<ComplianceControl[]>;
  mapping(standard: ComplianceStandard): Promise<{ code: string; label: string; findings: number }[]>;
}

export interface VulnerabilityService {
  list(params?: QueryParams): Promise<Paginated<Vulnerability>>;
  getById(id: ID): Promise<Vulnerability>;
  related(id: ID): Promise<Vulnerability[]>;
  bulkUpdateStatus(ids: ID[], status: IssueStatus): Promise<void>;
  assign(ids: ID[], assignee: string): Promise<void>;
  export(params: QueryParams, format: ExportFormat): Promise<Blob>;
  facets(): Promise<{
    severities: { value: Severity; count: number }[];
    domains: { value: SecurityDomain; count: number }[];
    projects: { value: string; count: number }[];
    statuses: { value: IssueStatus; count: number }[];
  }>;
}

export interface EvidenceService {
  list(params?: QueryParams): Promise<Paginated<Evidence>>;
  forFinding(findingId: ID): Promise<Evidence[]>;
  getById(id: ID): Promise<Evidence>;
}

export interface RemediationService {
  list(params?: QueryParams): Promise<Paginated<RemediationTask>>;
  getByFinding(findingId: ID): Promise<RemediationTask | undefined>;
  toggleChecklistItem(taskId: ID, itemId: ID, done: boolean): Promise<RemediationTask>;
  updateStatus(taskId: ID, status: IssueStatus): Promise<RemediationTask>;
}

export interface ExceptionService {
  list(params?: QueryParams): Promise<Paginated<SecurityException>>;
  create(input: Omit<SecurityException, keyof AuditableEntity | "auditTrail" | "status">): Promise<SecurityException>;
  decide(id: ID, status: ApprovalStatus, note?: string): Promise<SecurityException>;
}

export interface PolicyService {
  list(params?: QueryParams): Promise<Paginated<SecurityPolicy>>;
  toggle(id: ID, enabled: boolean): Promise<SecurityPolicy>;
  riskMatrix(): Promise<RiskMatrixCell[]>;
  severityRules(): Promise<SeverityRule[]>;
}

export interface SecurityReportService {
  list(params?: QueryParams): Promise<Paginated<SecurityReportDefinition>>;
  generate(
    kind: SecurityReportDefinition["kind"],
    format: ExportFormat,
    options?: { language?: ReportLanguage; scanId?: ID; title?: string },
  ): Promise<SecurityReportDefinition>;
  download?(id: ID): Promise<Blob>;
}

/** Registry keys for the shared DI container. */
export interface SecurityServiceMap {
  securityDashboardService: SecurityDashboardService;
  assetService: AssetService;
  attackSurfaceService: AttackSurfaceService;
  scanService: ScanService;
  webSecurityService: WebSecurityService;
  apiSecurityService: ApiSecurityService;
  authenticationSecurityService: AuthenticationSecurityService;
  authorizationSecurityService: AuthorizationSecurityService;
  networkSecurityService: NetworkSecurityService;
  dependencyService: DependencySecurityService;
  secretScannerService: SecretScannerService;
  configurationService: ConfigurationService;
  cloudSecurityService: CloudSecurityService;
  containerSecurityService: ContainerSecurityService;
  complianceService: ComplianceService;
  vulnerabilityService: VulnerabilityService;
  evidenceService: EvidenceService;
  remediationService: RemediationService;
  exceptionService: ExceptionService;
  policyService: PolicyService;
  securityReportService: SecurityReportService;
}

/**
 * Merge the Security contracts into the shared DI container so feature code can
 * resolve them with the Volume 2.5 API: `getService("vulnerabilityService")`.
 */
declare module "@/shared/services/contracts" {
  interface SharedServiceMap extends SecurityServiceMap {}
}
