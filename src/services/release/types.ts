/**
 * Release Readiness Center — domain models and service contracts.
 *
 * INTERFACES ONLY. No implementation, no transport details.
 * Every contract is shaped so an ASP.NET Core API can satisfy it verbatim.
 */
import type {
  ApprovalStatus,
  EnvironmentType,
  ExportFormat,
  RiskLevel,
  Severity,
} from "@/shared/enums";
import type { ID, ISODateString, MetricCardModel, Paginated, QueryParams } from "@/shared/types";

/* ------------------------------------------------------------------ enums */

export const ReleaseStatus = {
  Draft: "draft",
  InProgress: "in-progress",
  Blocked: "blocked",
  AwaitingApproval: "awaiting-approval",
  Approved: "approved",
  Rejected: "rejected",
  Released: "released",
  RolledBack: "rolled-back",
} as const;
export type ReleaseStatus = (typeof ReleaseStatus)[keyof typeof ReleaseStatus];

export const ApplicationType = {
  Website: "website",
  Api: "api",
  Saas: "saas",
  Mobile: "mobile",
  Desktop: "desktop",
  Internal: "internal-system",
} as const;
export type ApplicationType = (typeof ApplicationType)[keyof typeof ApplicationType];

export const ReleaseDimension = {
  Automation: "automation",
  Security: "security",
  Performance: "performance",
  Accessibility: "accessibility",
  Seo: "seo",
  Compliance: "compliance",
  BusinessLogic: "business-logic",
  AiReview: "ai-review",
  DeveloperReview: "developer-review",
} as const;
export type ReleaseDimension = (typeof ReleaseDimension)[keyof typeof ReleaseDimension];

export const GateStatus = {
  Passed: "passed",
  Warning: "warning",
  Failed: "failed",
  Pending: "pending",
  Skipped: "skipped",
  Overridden: "overridden",
} as const;
export type GateStatus = (typeof GateStatus)[keyof typeof GateStatus];

export const PipelineStageStatus = {
  Pending: "pending",
  Running: "running",
  Passed: "passed",
  Warning: "warning",
  Failed: "failed",
  Blocked: "blocked",
  Skipped: "skipped",
} as const;
export type PipelineStageStatus = (typeof PipelineStageStatus)[keyof typeof PipelineStageStatus];

export const CheckStatus = {
  Pass: "pass",
  Warn: "warn",
  Fail: "fail",
  NotApplicable: "not-applicable",
  Pending: "pending",
} as const;
export type CheckStatus = (typeof CheckStatus)[keyof typeof CheckStatus];

export const ReleaseKind = {
  Major: "major",
  Minor: "minor",
  Patch: "patch",
  Hotfix: "hotfix",
  Rollback: "rollback",
} as const;
export type ReleaseKind = (typeof ReleaseKind)[keyof typeof ReleaseKind];

export type CheckCategory =
  | "business-validation"
  | "accessibility"
  | "performance"
  | "seo"
  | "compliance";

/* ----------------------------------------------------------------- models */

export interface ReleaseAssessment {
  id: ID;
  name: string;
  description?: string;
  projectId: ID;
  projectName: string;
  version: string;
  environment: EnvironmentType;
  applicationType: ApplicationType;
  repository: string;
  repositoryUrl: string;
  branch: string;
  productionUrl: string;
  deploymentTarget: string;
  status: ReleaseStatus;
  readinessScore: number;
  aiConfidence: number;
  blockingIssues: number;
  openFindings: number;
  owner: string;
  createdAt: ISODateString;
  updatedAt: ISODateString;
  targetDate: ISODateString;
}

export interface AssessmentDraft {
  name: string;
  description?: string;
  projectId: ID;
  environment: EnvironmentType;
  applicationType: ApplicationType;
  repositoryUrl: string;
  branch: string;
  productionUrl: string;
  deploymentTarget: string;
  version: string;
}

export interface DimensionScore {
  dimension: ReleaseDimension;
  label: string;
  score: number;
  weight: number;
  threshold: number;
  delta: number;
  passing: boolean;
  contribution: number;
}

export interface ReadinessScore {
  assessmentId: ID;
  overall: number;
  threshold: number;
  verdict: "ready" | "conditional" | "not-ready";
  dimensions: DimensionScore[];
  computedAt: ISODateString;
}

export interface QualityGate {
  id: ID;
  assessmentId: ID;
  name: string;
  dimension: ReleaseDimension;
  status: GateStatus;
  weight: number;
  threshold: number;
  score: number;
  blocking: boolean;
  recommendation: string;
  requiredAction: string;
  overridePolicy: string;
  overriddenBy?: string;
  updatedAt: ISODateString;
}

export interface PipelineStage {
  id: ID;
  assessmentId: ID;
  order: number;
  label: string;
  description: string;
  status: PipelineStageStatus;
  checksPassed: number;
  checksTotal: number;
  durationMs?: number;
  startedAt?: ISODateString;
  completedAt?: ISODateString;
  owner: string;
}

export interface ApprovalRecord {
  id: ID;
  assessmentId: ID;
  role: string;
  approver: string;
  status: ApprovalStatus;
  order: number;
  required: boolean;
  comment?: string;
  decidedAt?: ISODateString;
  signature?: string;
}

export interface ReleaseComment {
  id: ID;
  assessmentId: ID;
  author: string;
  role: string;
  body: string;
  createdAt: ISODateString;
}

export interface ReleaseEvidence {
  id: ID;
  assessmentId: ID;
  title: string;
  kind: "screenshot" | "log" | "report" | "trace" | "scan" | "video" | "attestation";
  dimension: ReleaseDimension;
  sizeBytes: number;
  hash: string;
  capturedAt: ISODateString;
  capturedBy: string;
  reference: string;
}

export interface CriteriaCheck {
  id: ID;
  assessmentId: ID;
  category: CheckCategory;
  group: string;
  label: string;
  description: string;
  status: CheckStatus;
  severity: Severity;
  score: number;
  standard?: string;
  recommendation: string;
  owner: string;
  evidenceId?: ID;
  updatedAt: ISODateString;
}

export interface CategorySummary {
  category: CheckCategory;
  score: number;
  passed: number;
  warned: number;
  failed: number;
  total: number;
  groups: { group: string; score: number; passed: number; total: number }[];
}

export interface WebVital {
  id: ID;
  label: string;
  metric: "LCP" | "CLS" | "INP" | "TTFB" | "FCP" | "TBT";
  value: number;
  unit: "ms" | "score" | "s";
  budget: number;
  status: CheckStatus;
  page: string;
}

export interface ComplianceFrameworkStatus {
  id: ID;
  name: string;
  version: string;
  controlsTotal: number;
  controlsPassed: number;
  controlsFailed: number;
  score: number;
  status: CheckStatus;
  lastAssessedAt: ISODateString;
}

export interface RiskEntry {
  id: ID;
  assessmentId: ID;
  title: string;
  dimension: ReleaseDimension;
  likelihood: 1 | 2 | 3 | 4 | 5;
  businessImpact: 1 | 2 | 3 | 4 | 5;
  technicalImpact: 1 | 2 | 3 | 4 | 5;
  operationalImpact: 1 | 2 | 3 | 4 | 5;
  complianceImpact: 1 | 2 | 3 | 4 | 5;
  overall: RiskLevel;
  mitigation: string;
  owner: string;
}

export interface RiskHeatmapCell {
  likelihood: number;
  impact: number;
  count: number;
  level: RiskLevel;
}

export interface DeploymentChecklistItem {
  id: ID;
  assessmentId: ID;
  category: string;
  label: string;
  description: string;
  status: CheckStatus;
  required: boolean;
  owner: string;
  updatedAt: ISODateString;
}

export interface BlockingIssue {
  id: ID;
  assessmentId: ID;
  title: string;
  dimension: ReleaseDimension;
  severity: Severity;
  gateId?: ID;
  owner: string;
  detectedAt: ISODateString;
}

export interface ReleaseCertificate {
  id: ID;
  assessmentId: ID;
  certificateNumber: string;
  projectName: string;
  version: string;
  environment: EnvironmentType;
  releaseDate: ISODateString;
  issuedBy: string;
  overallScore: number;
  scores: DimensionScore[];
  complianceStatus: ComplianceFrameworkStatus[];
  approvals: ApprovalRecord[];
  signaturePlaceholder: string;
  qrPayload: string;
  validUntil: ISODateString;
}

export interface ReleaseHistoryEntry {
  id: ID;
  projectName: string;
  version: string;
  kind: ReleaseKind;
  status: ReleaseStatus;
  releasedAt: ISODateString;
  readinessScore: number;
  incidents: number;
  changes: number;
  certificateId?: ID;
  notes: string;
}

export interface VersionComparison {
  base: ReleaseHistoryEntry;
  target: ReleaseHistoryEntry;
  dimensions: { dimension: ReleaseDimension; base: number; target: number; delta: number }[];
}

export interface ReleaseReportDefinition {
  id: ID;
  name: string;
  audience: "executive" | "developer" | "qa" | "security" | "compliance" | "client";
  description: string;
  sections: string[];
  formats: ExportFormat[];
  lastGeneratedAt?: ISODateString;
}

export interface ReleasePolicy {
  id: ID;
  name: string;
  category: "release" | "approval" | "gate" | "threshold" | "notification" | "certificate";
  description: string;
  value: string;
  enabled: boolean;
  updatedAt: ISODateString;
}

export interface ReleaseDashboardOverview {
  metrics: MetricCardModel[];
  readinessTrend: { date: string; readiness: number; risk: number }[];
  historicalReleases: { date: string; released: number; blocked: number; rolledBack: number }[];
  riskDistribution: { level: RiskLevel; count: number }[];
  gateTrend: { date: string; passed: number; failed: number; overridden: number }[];
  activeAssessment: ReleaseAssessment;
  blockingIssues: BlockingIssue[];
}

/* --------------------------------------------------------------- contracts */

export interface ReleaseDashboardService {
  getOverview(range?: "7d" | "30d" | "90d"): Promise<ReleaseDashboardOverview>;
  metrics(assessmentId?: ID): Promise<MetricCardModel[]>;
  blockingIssues(assessmentId?: ID): Promise<BlockingIssue[]>;
}

export interface AssessmentService {
  list(params?: QueryParams): Promise<Paginated<ReleaseAssessment>>;
  getById(id: ID): Promise<ReleaseAssessment>;
  current(): Promise<ReleaseAssessment>;
  create(draft: AssessmentDraft): Promise<ReleaseAssessment>;
  update(id: ID, patch: Partial<AssessmentDraft>): Promise<ReleaseAssessment>;
  archive(ids: ID[]): Promise<void>;
  facets(): Promise<{ statuses: { value: string; count: number }[]; types: { value: string; count: number }[] }>;
  export(params: QueryParams, format: ExportFormat): Promise<Blob>;
}

export interface ReadinessScoreService {
  get(assessmentId: ID): Promise<ReadinessScore>;
  breakdown(assessmentId: ID): Promise<DimensionScore[]>;
  simulate(assessmentId: ID, overrides: Partial<Record<ReleaseDimension, number>>): Promise<ReadinessScore>;
  trend(assessmentId: ID): Promise<{ date: string; readiness: number }[]>;
}

export interface QualityGateService {
  list(assessmentId: ID): Promise<QualityGate[]>;
  getById(id: ID): Promise<QualityGate>;
  override(id: ID, justification: string): Promise<QualityGate>;
  revalidate(ids: ID[]): Promise<void>;
  updateThreshold(id: ID, threshold: number): Promise<QualityGate>;
}

export interface PipelineService {
  stages(assessmentId: ID): Promise<PipelineStage[]>;
  run(assessmentId: ID): Promise<void>;
  cancel(assessmentId: ID): Promise<void>;
  stageLog(stageId: ID): Promise<string[]>;
}

export interface ApprovalService {
  list(assessmentId: ID): Promise<ApprovalRecord[]>;
  decide(id: ID, decision: ApprovalStatus, comment?: string): Promise<ApprovalRecord>;
  comments(assessmentId: ID): Promise<ReleaseComment[]>;
  addComment(assessmentId: ID, body: string): Promise<ReleaseComment>;
  sign(id: ID, signature: string): Promise<ApprovalRecord>;
}

export interface CriteriaService {
  checks(assessmentId: ID, params?: QueryParams): Promise<Paginated<CriteriaCheck>>;
  summary(assessmentId: ID): Promise<CategorySummary>;
  updateStatus(ids: ID[], status: CheckStatus): Promise<void>;
  export(assessmentId: ID, format: ExportFormat): Promise<Blob>;
}

export type BusinessValidationService = CriteriaService;
export type AccessibilityService = CriteriaService;
export type SeoService = CriteriaService;

export interface PerformanceService extends CriteriaService {
  webVitals(assessmentId: ID): Promise<WebVital[]>;
  budgets(assessmentId: ID): Promise<{ id: ID; label: string; value: number; budget: number; unit: string }[]>;
}

export interface ComplianceService extends CriteriaService {
  frameworks(assessmentId: ID): Promise<ComplianceFrameworkStatus[]>;
}

export interface RiskService {
  list(assessmentId: ID, params?: QueryParams): Promise<Paginated<RiskEntry>>;
  heatmap(assessmentId: ID): Promise<RiskHeatmapCell[]>;
  distribution(assessmentId: ID): Promise<{ level: RiskLevel; count: number }[]>;
  accept(ids: ID[], justification: string): Promise<void>;
}

export interface DeploymentChecklistService {
  list(assessmentId: ID): Promise<DeploymentChecklistItem[]>;
  toggle(id: ID, status: CheckStatus): Promise<DeploymentChecklistItem>;
  progress(assessmentId: ID): Promise<{ completed: number; total: number; blocking: number }>;
}

export interface CertificateService {
  list(params?: QueryParams): Promise<Paginated<ReleaseCertificate>>;
  getById(id: ID): Promise<ReleaseCertificate>;
  forAssessment(assessmentId: ID): Promise<ReleaseCertificate>;
  issue(assessmentId: ID): Promise<ReleaseCertificate>;
  revoke(id: ID, reason: string): Promise<void>;
  download(id: ID, format: ExportFormat): Promise<Blob>;
}

export interface ReleaseHistoryService {
  list(params?: QueryParams): Promise<Paginated<ReleaseHistoryEntry>>;
  timeline(limit?: number): Promise<ReleaseHistoryEntry[]>;
  compare(baseId: ID, targetId: ID): Promise<VersionComparison>;
}

export interface ReleaseReportService {
  definitions(): Promise<ReleaseReportDefinition[]>;
  generate(definitionId: ID, assessmentId: ID, format: ExportFormat): Promise<Blob>;
  schedule(definitionId: ID, cron: string): Promise<void>;
}

export interface ReleaseSettingsService {
  policies(category?: ReleasePolicy["category"]): Promise<ReleasePolicy[]>;
  updatePolicy(id: ID, patch: Partial<ReleasePolicy>): Promise<ReleasePolicy>;
}

declare module "@/shared/services/contracts" {
  interface SharedServiceMap {
    releaseDashboardService: ReleaseDashboardService;
    assessmentService: AssessmentService;
    readinessScoreService: ReadinessScoreService;
    qualityGateService: QualityGateService;
    pipelineService: PipelineService;
    approvalService: ApprovalService;
    businessValidationService: BusinessValidationService;
    accessibilityService: AccessibilityService;
    performanceService: PerformanceService;
    seoService: SeoService;
    releaseComplianceService: ComplianceService;
    riskService: RiskService;
    deploymentChecklistService: DeploymentChecklistService;
    certificateService: CertificateService;
    releaseHistoryService: ReleaseHistoryService;
    releaseReportService: ReleaseReportService;
    releaseSettingsService: ReleaseSettingsService;
  }
}
