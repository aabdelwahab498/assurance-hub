/** Security module — service interfaces. Documentation only; no implementations. */
import type { ApprovalStatus, ExportFormat, ID, IssueStatus, Paginated, QueryParams, ReportLanguage, RiskLevel, Severity } from "../common";
import type { CreateScanRequest, ReverifyFindingRequest } from "./dtos";
import type {
  AssetType,
  ComplianceStandard,
  SecurityDomain,
} from "./enums";
import type {
  CloudResourceFinding,
  ComplianceControl,
  ComplianceFramework,
  ConfigurationCheck,
  ContainerFinding,
  DependencyPackage,
  Evidence,
  RemediationTask,
  RiskMatrixCell,
  ScanLogLine,
  ScanProfile,
  SecretFinding,
  SecurityAsset,
  SecurityCheck,
  SecurityException,
  SecurityOverview,
  SecurityPolicy,
  SecurityReportDefinition,
  SecurityScan,
  SeverityRule,
  SurfaceEntry,
  Vulnerability,
} from "./models";

export interface SecurityDashboardService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/overview` */
  getOverview(range?: "7d" | "30d" | "90d"): Promise<SecurityOverview>;
}

export interface AssetService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/assets` */
  list(params?: QueryParams): Promise<Paginated<SecurityAsset>>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/assets/{id}` */
  getById(id: ID): Promise<SecurityAsset>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/assets/summary-by-type` */
  summaryByType(): Promise<{ type: AssetType; count: number; atRisk: number }[]>;
  /** Requires `Permission.ReportExport`. `GET /api/v1/security/assets/export` */
  export(params: QueryParams, format: ExportFormat): Promise<Blob>;
}

export interface AttackSurfaceService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/attack-surface` */
  list(params?: QueryParams): Promise<Paginated<SurfaceEntry>>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/attack-surface/summary` */
  summary(): Promise<{ kind: string; count: number; exposedCount: number }[]>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/attack-surface/discovery-timeline` */
  discoveryTimeline(): Promise<{ date: string; discovered: number; retired: number }[]>;
}

export interface ScanService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/scans` */
  list(params?: QueryParams): Promise<Paginated<SecurityScan>>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/scans/{id}` */
  getById(id: ID): Promise<SecurityScan>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/scans/queue` */
  queue(): Promise<SecurityScan[]>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/scans/{scanId}/logs` */
  logs(scanId: ID): Promise<ScanLogLine[]>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/scans/profiles` */
  profiles(): Promise<ScanProfile[]>;
  /** Requires `Permission.ExecutionRun`. `POST /api/v1/security/scans` */
  create(input: CreateScanRequest): Promise<SecurityScan>;
  /** Requires `Permission.ExecutionRun`. `POST /api/v1/security/scans/reverify` */
  reverify?(input: ReverifyFindingRequest): Promise<SecurityScan>;
  /** Requires `Permission.ExecutionCancel`. `POST /api/v1/security/scans/{id}/cancel` */
  cancel(id: ID): Promise<void>;
}

/** One contract shape shared by every domain-specific security surface. */
export interface DomainSecurityService {
  domain: SecurityDomain;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/{domain}/checks` */
  checks(): Promise<SecurityCheck[]>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/{domain}/findings` */
  findings(params?: QueryParams): Promise<Paginated<Vulnerability>>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/{domain}/coverage` */
  coverage(): Promise<{ label: string; value: number }[]>;
}

export interface WebSecurityService extends DomainSecurityService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/web/owasp-breakdown` */
  owaspBreakdown(): Promise<{ category: string; label: string; count: number }[]>;
}

export interface ApiSecurityService extends DomainSecurityService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/api/specs` */
  specs(): Promise<{ id: ID; name: string; kind: string; endpoints: number; covered: number; issues: number }[]>;
}

export interface AuthenticationSecurityService extends DomainSecurityService {}
export interface AuthorizationSecurityService extends DomainSecurityService {}
export interface NetworkSecurityService extends DomainSecurityService {}

export interface DependencySecurityService extends DomainSecurityService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/dependencies/packages` */
  packages(params?: QueryParams): Promise<Paginated<DependencyPackage>>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/dependencies/license-summary` */
  licenseSummary(): Promise<{ license: string; count: number; risk: RiskLevel }[]>;
}

export interface SecretScannerService extends DomainSecurityService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/secrets` */
  secrets(params?: QueryParams): Promise<Paginated<SecretFinding>>;
}

export interface ConfigurationService extends DomainSecurityService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/configuration/checks` */
  configurationChecks(target?: string): Promise<ConfigurationCheck[]>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/configuration/targets` */
  targets(): Promise<string[]>;
}

export interface CloudSecurityService extends DomainSecurityService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/cloud/resources` */
  resources(params?: QueryParams): Promise<Paginated<CloudResourceFinding>>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/cloud/provider-summary` */
  providerSummary(): Promise<{ provider: "aws" | "azure" | "gcp"; accounts: number; findings: Record<Severity, number> }[]>;
}

export interface ContainerSecurityService extends DomainSecurityService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/containers/images` */
  images(params?: QueryParams): Promise<Paginated<ContainerFinding>>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/containers/surface-summary` */
  surfaceSummary(): Promise<{ surface: ContainerFinding["surface"]; count: number; critical: number }[]>;
}

export interface ComplianceService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/compliance/frameworks` */
  frameworks(): Promise<ComplianceFramework[]>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/compliance/frameworks/{frameworkId}/controls` */
  controls(frameworkId: ID): Promise<ComplianceControl[]>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/compliance/mapping/{standard}` */
  mapping(standard: ComplianceStandard): Promise<{ code: string; label: string; findings: number }[]>;
}

export interface VulnerabilityService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/vulnerabilities` */
  list(params?: QueryParams): Promise<Paginated<Vulnerability>>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/vulnerabilities/{id}` */
  getById(id: ID): Promise<Vulnerability>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/vulnerabilities/{id}/related` */
  related(id: ID): Promise<Vulnerability[]>;
  /** Requires `Permission.SecurityTriage`. `PATCH /api/v1/security/vulnerabilities/bulk-status` */
  bulkUpdateStatus(ids: ID[], status: IssueStatus): Promise<void>;
  /** Requires `Permission.SecurityTriage`. `PATCH /api/v1/security/vulnerabilities/assign` */
  assign(ids: ID[], assignee: string): Promise<void>;
  /** Requires `Permission.ReportExport`. `GET /api/v1/security/vulnerabilities/export` */
  export(params: QueryParams, format: ExportFormat): Promise<Blob>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/vulnerabilities/facets` */
  facets(): Promise<{
    severities: { value: Severity; count: number }[];
    domains: { value: SecurityDomain; count: number }[];
    projects: { value: string; count: number }[];
    statuses: { value: IssueStatus; count: number }[];
  }>;
}

export interface EvidenceService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/evidence` */
  list(params?: QueryParams): Promise<Paginated<Evidence>>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/findings/{findingId}/evidence` */
  forFinding(findingId: ID): Promise<Evidence[]>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/evidence/{id}` */
  getById(id: ID): Promise<Evidence>;
}

export interface RemediationService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/remediation-tasks` */
  list(params?: QueryParams): Promise<Paginated<RemediationTask>>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/remediation-tasks/by-finding/{findingId}` */
  getByFinding(findingId: ID): Promise<RemediationTask | undefined>;
  /** Requires `Permission.FixApply`. `PATCH /api/v1/security/remediation-tasks/{taskId}/checklist/{itemId}` */
  toggleChecklistItem(taskId: ID, itemId: ID, done: boolean): Promise<RemediationTask>;
  /** Requires `Permission.FixApply`. `PATCH /api/v1/security/remediation-tasks/{taskId}/status` */
  updateStatus(taskId: ID, status: IssueStatus): Promise<RemediationTask>;
}

export interface ExceptionService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/exceptions` */
  list(params?: QueryParams): Promise<Paginated<SecurityException>>;
  /** Requires `Permission.SecurityTriage`. `POST /api/v1/security/exceptions` */
  create(input: Omit<SecurityException, "id" | "createdAt" | "updatedAt" | "auditTrail" | "status">): Promise<SecurityException>;
  /** Requires `Permission.FixApprove`. `POST /api/v1/security/exceptions/{id}/decide` */
  decide(id: ID, status: ApprovalStatus, note?: string): Promise<SecurityException>;
}

export interface PolicyService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/policies` */
  list(params?: QueryParams): Promise<Paginated<SecurityPolicy>>;
  /** Requires `Permission.SecurityTriage`. `PATCH /api/v1/security/policies/{id}/toggle` */
  toggle(id: ID, enabled: boolean): Promise<SecurityPolicy>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/policies/risk-matrix` */
  riskMatrix(): Promise<RiskMatrixCell[]>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/security/policies/severity-rules` */
  severityRules(): Promise<SeverityRule[]>;
}

export interface SecurityReportService {
  /** Requires `Permission.ReportRead`. `GET /api/v1/security/reports` */
  list(params?: QueryParams): Promise<Paginated<SecurityReportDefinition>>;
  /** Requires `Permission.ReportExport`. `POST /api/v1/security/reports/generate` */
  generate(
    kind: SecurityReportDefinition["kind"],
    format: ExportFormat,
    options?: { language?: ReportLanguage; scanId?: ID; title?: string },
  ): Promise<SecurityReportDefinition>;
  /** Requires `Permission.ReportRead`. `GET /api/v1/security/reports/{id}/download` */
  download?(id: ID): Promise<Blob>;
}
