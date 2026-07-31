/** Release Readiness Center — service interfaces. Documentation only; no implementations. */
import type { ApprovalStatus, ExportFormat, ID, Paginated, QueryParams } from "../common";
import type { CheckStatus, ReleaseDimension } from "./enums";
import type {
  ApprovalRecord, AssessmentDraft, BlockingIssue, CategorySummary, ComplianceFrameworkStatus, CriteriaCheck,
  DeploymentChecklistItem, DimensionScore, PipelineStage, QualityGate, ReadinessScore, ReleaseAssessment,
  ReleaseCertificate, ReleaseComment, ReleaseDashboardOverview, ReleaseHistoryEntry, ReleasePolicy,
  ReleaseReportDefinition, RiskEntry, RiskHeatmapCell, VersionComparison, WebVital,
} from "./models";
import type { MetricCardModel } from "../common";

export interface ReleaseDashboardService {
  /** Requires `Permission.ProjectRead`. `GET /api/v1/release/overview` */
  getOverview(range?: "7d" | "30d" | "90d"): Promise<ReleaseDashboardOverview>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/release/metrics` */
  metrics(assessmentId?: ID): Promise<MetricCardModel[]>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/release/blocking-issues` */
  blockingIssues(assessmentId?: ID): Promise<BlockingIssue[]>;
}

export interface AssessmentService {
  /** Requires `Permission.ProjectRead`. `GET /api/v1/release/assessments` */
  list(params?: QueryParams): Promise<Paginated<ReleaseAssessment>>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/release/assessments/{id}` */
  getById(id: ID): Promise<ReleaseAssessment>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/release/assessments/current` */
  current(): Promise<ReleaseAssessment>;
  /** Requires `Permission.ProjectWrite`. `POST /api/v1/release/assessments` */
  create(draft: AssessmentDraft): Promise<ReleaseAssessment>;
  /** Requires `Permission.ProjectWrite`. `PATCH /api/v1/release/assessments/{id}` */
  update(id: ID, patch: Partial<AssessmentDraft>): Promise<ReleaseAssessment>;
  /** Requires `Permission.ProjectDelete`. `POST /api/v1/release/assessments/archive` */
  archive(ids: ID[]): Promise<void>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/release/assessments/facets` */
  facets(): Promise<{ statuses: { value: string; count: number }[]; types: { value: string; count: number }[] }>;
  /** Requires `Permission.ReportExport`. `POST /api/v1/release/assessments/export` */
  export(params: QueryParams, format: ExportFormat): Promise<Blob>;
}

export interface ReadinessScoreService {
  /** Requires `Permission.ProjectRead`. `GET /api/v1/release/assessments/{assessmentId}/readiness` */
  get(assessmentId: ID): Promise<ReadinessScore>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/release/assessments/{assessmentId}/readiness/breakdown` */
  breakdown(assessmentId: ID): Promise<DimensionScore[]>;
  /** Requires `Permission.ProjectWrite`. `POST /api/v1/release/assessments/{assessmentId}/readiness/simulate` */
  simulate(assessmentId: ID, overrides: Partial<Record<ReleaseDimension, number>>): Promise<ReadinessScore>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/release/assessments/{assessmentId}/readiness/trend` */
  trend(assessmentId: ID): Promise<{ date: string; readiness: number }[]>;
}

export interface QualityGateService {
  /** Requires `Permission.ProjectRead`. `GET /api/v1/release/assessments/{assessmentId}/gates` */
  list(assessmentId: ID): Promise<QualityGate[]>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/release/gates/{id}` */
  getById(id: ID): Promise<QualityGate>;
  /** Requires `Permission.FixApprove`. `POST /api/v1/release/gates/{id}/override` */
  override(id: ID, justification: string): Promise<QualityGate>;
  /** Requires `Permission.ProjectWrite`. `POST /api/v1/release/gates/revalidate` */
  revalidate(ids: ID[]): Promise<void>;
  /** Requires `Permission.ProjectWrite`. `PATCH /api/v1/release/gates/{id}/threshold` */
  updateThreshold(id: ID, threshold: number): Promise<QualityGate>;
}

export interface PipelineService {
  /** Requires `Permission.ProjectRead`. `GET /api/v1/release/assessments/{assessmentId}/pipeline` */
  stages(assessmentId: ID): Promise<PipelineStage[]>;
  /** Requires `Permission.ExecutionRun`. `POST /api/v1/release/assessments/{assessmentId}/pipeline/run` */
  run(assessmentId: ID): Promise<void>;
  /** Requires `Permission.ExecutionCancel`. `POST /api/v1/release/assessments/{assessmentId}/pipeline/cancel` */
  cancel(assessmentId: ID): Promise<void>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/release/pipeline/stages/{stageId}/log` */
  stageLog(stageId: ID): Promise<string[]>;
}

export interface ApprovalService {
  /** Requires `Permission.ProjectRead`. `GET /api/v1/release/assessments/{assessmentId}/approvals` */
  list(assessmentId: ID): Promise<ApprovalRecord[]>;
  /** Requires `Permission.FixApprove`. `POST /api/v1/release/approvals/{id}/decide` */
  decide(id: ID, decision: ApprovalStatus, comment?: string): Promise<ApprovalRecord>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/release/assessments/{assessmentId}/comments` */
  comments(assessmentId: ID): Promise<ReleaseComment[]>;
  /** Requires `Permission.ProjectWrite`. `POST /api/v1/release/assessments/{assessmentId}/comments` */
  addComment(assessmentId: ID, body: string): Promise<ReleaseComment>;
  /** Requires `Permission.FixApprove`. `POST /api/v1/release/approvals/{id}/sign` */
  sign(id: ID, signature: string): Promise<ApprovalRecord>;
}

export interface CriteriaService {
  /** Requires `Permission.ProjectRead`. `GET /api/v1/release/assessments/{assessmentId}/criteria` */
  checks(assessmentId: ID, params?: QueryParams): Promise<Paginated<CriteriaCheck>>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/release/assessments/{assessmentId}/criteria/summary` */
  summary(assessmentId: ID): Promise<CategorySummary>;
  /** Requires `Permission.ProjectWrite`. `PATCH /api/v1/release/criteria/status` */
  updateStatus(ids: ID[], status: CheckStatus): Promise<void>;
  /** Requires `Permission.ReportExport`. `POST /api/v1/release/assessments/{assessmentId}/criteria/export` */
  export(assessmentId: ID, format: ExportFormat): Promise<Blob>;
}

export type BusinessValidationService = CriteriaService;
export type AccessibilityService = CriteriaService;
export type SeoService = CriteriaService;

export interface PerformanceService extends CriteriaService {
  /** Requires `Permission.ProjectRead`. `GET /api/v1/release/assessments/{assessmentId}/performance/web-vitals` */
  webVitals(assessmentId: ID): Promise<WebVital[]>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/release/assessments/{assessmentId}/performance/budgets` */
  budgets(assessmentId: ID): Promise<{ id: ID; label: string; value: number; budget: number; unit: string }[]>;
}

export interface ComplianceService extends CriteriaService {
  /** Requires `Permission.ProjectRead`. `GET /api/v1/release/assessments/{assessmentId}/compliance/frameworks` */
  frameworks(assessmentId: ID): Promise<ComplianceFrameworkStatus[]>;
}

export interface RiskService {
  /** Requires `Permission.ProjectRead`. `GET /api/v1/release/assessments/{assessmentId}/risks` */
  list(assessmentId: ID, params?: QueryParams): Promise<Paginated<RiskEntry>>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/release/assessments/{assessmentId}/risks/heatmap` */
  heatmap(assessmentId: ID): Promise<RiskHeatmapCell[]>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/release/assessments/{assessmentId}/risks/distribution` */
  distribution(assessmentId: ID): Promise<{ level: string; count: number }[]>;
  /** Requires `Permission.FixApprove`. `POST /api/v1/release/risks/accept` */
  accept(ids: ID[], justification: string): Promise<void>;
}

export interface DeploymentChecklistService {
  /** Requires `Permission.ProjectRead`. `GET /api/v1/release/assessments/{assessmentId}/checklist` */
  list(assessmentId: ID): Promise<DeploymentChecklistItem[]>;
  /** Requires `Permission.ProjectWrite`. `PATCH /api/v1/release/checklist/{id}` */
  toggle(id: ID, status: CheckStatus): Promise<DeploymentChecklistItem>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/release/assessments/{assessmentId}/checklist/progress` */
  progress(assessmentId: ID): Promise<{ completed: number; total: number; blocking: number }>;
}

export interface CertificateService {
  /** Requires `Permission.ProjectRead`. `GET /api/v1/release/certificates` */
  list(params?: QueryParams): Promise<Paginated<ReleaseCertificate>>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/release/certificates/{id}` */
  getById(id: ID): Promise<ReleaseCertificate>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/release/assessments/{assessmentId}/certificate` */
  forAssessment(assessmentId: ID): Promise<ReleaseCertificate>;
  /** Requires `Permission.FixApprove`. `POST /api/v1/release/assessments/{assessmentId}/certificate` */
  issue(assessmentId: ID): Promise<ReleaseCertificate>;
  /** Requires `Permission.FixApprove`. `POST /api/v1/release/certificates/{id}/revoke` */
  revoke(id: ID, reason: string): Promise<void>;
  /** Requires `Permission.ReportExport`. `GET /api/v1/release/certificates/{id}/download` */
  download(id: ID, format: ExportFormat): Promise<Blob>;
}

export interface ReleaseHistoryService {
  /** Requires `Permission.ProjectRead`. `GET /api/v1/release/history` */
  list(params?: QueryParams): Promise<Paginated<ReleaseHistoryEntry>>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/release/history/timeline` */
  timeline(limit?: number): Promise<ReleaseHistoryEntry[]>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/release/history/compare` */
  compare(baseId: ID, targetId: ID): Promise<VersionComparison>;
}

export interface ReleaseReportService {
  /** Requires `Permission.ReportRead`. `GET /api/v1/release/reports/definitions` */
  definitions(): Promise<ReleaseReportDefinition[]>;
  /** Requires `Permission.ReportExport`. `POST /api/v1/release/reports/{definitionId}/generate` */
  generate(definitionId: ID, assessmentId: ID, format: ExportFormat): Promise<Blob>;
  /** Requires `Permission.SettingsManage`. `POST /api/v1/release/reports/{definitionId}/schedule` */
  schedule(definitionId: ID, cron: string): Promise<void>;
}

export interface ReleaseSettingsService {
  /** Requires `Permission.SettingsManage`. `GET /api/v1/release/policies` */
  policies(category?: ReleasePolicy["category"]): Promise<ReleasePolicy[]>;
  /** Requires `Permission.SettingsManage`. `PATCH /api/v1/release/policies/{id}` */
  updatePolicy(id: ID, patch: Partial<ReleasePolicy>): Promise<ReleasePolicy>;
}
