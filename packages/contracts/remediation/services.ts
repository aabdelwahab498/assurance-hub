/** Remediation module — service interfaces. Documentation only; no implementations. */
import type { ExportFormat, ID, Paginated, QueryParams } from "../common";
import type { ExplanationAudience, FixDecision, RemediationReportKind, VerificationOutcome } from "./enums";
import type {
  AiExplanation,
  FixDiff,
  FixProposal,
  ImpactAnalysis,
  LearningEntry,
  PatchBundle,
  RegressionAnalysis,
  RelatedFindingsGroup,
  RemediationHistoryEntry,
  RemediationOverview,
  RemediationReport,
  RemediationSettings,
  RiskAnalysis,
  RootCauseAnalysis,
  RoadmapPhase,
  SourceFile,
  SourceNode,
  VerificationRun,
} from "./models";

export interface RemediationDashboardService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/remediation/overview` */
  getOverview(): Promise<RemediationOverview>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/remediation/roadmap` */
  getRoadmap(): Promise<RoadmapPhase[]>;
}

export interface RemediationRootCauseService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/remediation/findings/{findingId}/root-cause` */
  analyze(findingId: ID): Promise<RootCauseAnalysis>;
}

export interface AiExplanationService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/remediation/findings/{findingId}/explanation` */
  explain(findingId: ID, audience: ExplanationAudience): Promise<AiExplanation>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/remediation/explanation/audiences` */
  audiences(): Promise<{ value: ExplanationAudience; label: string; description: string }[]>;
}

export interface SourceExplorerService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/remediation/findings/{findingId}/source-tree` */
  tree(findingId: ID): Promise<SourceNode>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/remediation/findings/{findingId}/source-file` */
  file(findingId: ID, path: string): Promise<SourceFile>;
}

export interface DiffViewerService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/remediation/findings/{findingId}/diff` */
  diff(findingId: ID, optionId?: ID): Promise<FixDiff>;
}

export interface FixWorkspaceService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/remediation/findings/{findingId}/fix-proposal` */
  proposal(findingId: ID): Promise<FixProposal>;
  /** Requires `Permission.FixApply`. `POST /api/v1/remediation/findings/{findingId}/fix-proposal/generate` */
  generate(findingId: ID): Promise<FixProposal>;
  /** Requires `Permission.FixApply`. `PATCH /api/v1/remediation/findings/{findingId}/fix-proposal/select-option` */
  selectOption(findingId: ID, optionId: ID): Promise<FixProposal>;
  /** Requires `Permission.FixApprove`. `POST /api/v1/remediation/findings/{findingId}/fix-proposal/decide` */
  decide(findingId: ID, decision: FixDecision): Promise<FixProposal>;
}

export interface PatchGeneratorService {
  /** Requires `Permission.FixApply`. `POST /api/v1/remediation/findings/{findingId}/patch` */
  build(findingId: ID, optionId?: ID): Promise<PatchBundle>;
}

export interface RemediationVerificationService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/remediation/findings/{findingId}/verification` */
  history(findingId: ID): Promise<VerificationRun[]>;
  /** Requires `Permission.FixApply`. `POST /api/v1/remediation/findings/{findingId}/verification/rerun` */
  rerun(findingId: ID): Promise<VerificationRun>;
  /** Requires `Permission.FixApprove`. `PATCH /api/v1/remediation/verification/{runId}/outcome` */
  setOutcome(runId: ID, outcome: VerificationOutcome): Promise<VerificationRun>;
}

export interface RegressionService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/remediation/findings/{findingId}/regression` */
  analyze(findingId: ID): Promise<RegressionAnalysis>;
}

export interface RemediationRiskService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/remediation/findings/{findingId}/risk` */
  analyze(findingId: ID): Promise<RiskAnalysis>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/remediation/risk/matrix` */
  matrix(): Promise<RiskAnalysis[]>;
}

export interface ImpactAnalysisService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/remediation/findings/{findingId}/impact` */
  analyze(findingId: ID): Promise<ImpactAnalysis>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/remediation/findings/{findingId}/related` */
  related(findingId: ID): Promise<RelatedFindingsGroup>;
}

export interface LearningService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/remediation/learning` */
  list(params?: QueryParams): Promise<Paginated<LearningEntry>>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/remediation/learning/{id}` */
  get(id: ID): Promise<LearningEntry>;
  /** Requires `Permission.SecurityTriage`. `PATCH /api/v1/remediation/learning/{id}/rate` */
  rate(id: ID, usefulness: number): Promise<LearningEntry>;
}

export interface RemediationHistoryService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/remediation/history` */
  list(params?: QueryParams): Promise<Paginated<RemediationHistoryEntry>>;
}

export interface RemediationReportService {
  /** Requires `Permission.ReportRead`. `GET /api/v1/remediation/reports` */
  list(params?: QueryParams): Promise<Paginated<RemediationReport>>;
  /** Requires `Permission.ReportExport`. `POST /api/v1/remediation/reports/generate` */
  generate(kind: RemediationReportKind, format: ExportFormat): Promise<RemediationReport>;
  /** Requires `Permission.ReportExport`. `GET /api/v1/remediation/reports/{id}/export` */
  export(id: ID, format: ExportFormat): Promise<Blob>;
}

export interface RemediationSettingsService {
  /** Requires `Permission.SettingsManage`. `GET /api/v1/remediation/settings` */
  get(): Promise<RemediationSettings>;
  /** Requires `Permission.SettingsManage`. `PATCH /api/v1/remediation/settings` */
  update(patch: Partial<RemediationSettings>): Promise<RemediationSettings>;
}

/** Registry keys for the shared DI container. */
export interface RemediationServiceMap {
  remediationDashboardService: RemediationDashboardService;
  remediationRootCauseService: RemediationRootCauseService;
  aiExplanationService: AiExplanationService;
  sourceExplorerService: SourceExplorerService;
  diffViewerService: DiffViewerService;
  fixWorkspaceService: FixWorkspaceService;
  patchGeneratorService: PatchGeneratorService;
  remediationVerificationService: RemediationVerificationService;
  regressionService: RegressionService;
  remediationRiskService: RemediationRiskService;
  impactAnalysisService: ImpactAnalysisService;
  learningService: LearningService;
  remediationHistoryService: RemediationHistoryService;
  remediationReportService: RemediationReportService;
  remediationSettingsService: RemediationSettingsService;
}
