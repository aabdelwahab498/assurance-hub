/** AI Security Intelligence module — service interfaces. Documentation only; no implementations. */
import type { ExportFormat, ID, Paginated, QueryParams } from "../common";
import type {
  ConfidenceBand,
  DeveloperArtifactKind,
  ExecutiveArtifactKind,
  InvestigationStatus,
} from "./enums";
import type {
  AiDashboardOverview,
  AiFinding,
  AiInvestigation,
  AiInvestigationDetail,
  AiNote,
  AiSettings,
  AttackChain,
  AiRecommendation,
  AiReportDefinition,
  KnowledgeArticle,
  ModeledThreat,
  RemediationPlan,
  RiskMatrix,
  RootCauseAnalysis,
  ThreatModel,
  GeneratedArtifact,
} from "./models";

export interface AiDashboardService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/ai/overview` */
  getOverview(range?: "7d" | "30d" | "90d"): Promise<AiDashboardOverview>;
}

export interface AiInvestigationService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/ai/investigations` */
  list(params?: QueryParams): Promise<Paginated<AiInvestigation>>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/ai/investigations/{id}` */
  getById(id: ID): Promise<AiInvestigationDetail>;
  /** Requires `Permission.SecurityTriage`. `PATCH /api/v1/ai/investigations/status` */
  updateStatus(ids: ID[], status: InvestigationStatus): Promise<void>;
  /** Requires `Permission.SecurityTriage`. `PATCH /api/v1/ai/investigations/assign` */
  assign(ids: ID[], assignee: string): Promise<void>;
  /** Requires `Permission.SecurityTriage`. `PATCH /api/v1/ai/investigations/{id}/pin` */
  pin(id: ID, pinned: boolean): Promise<void>;
  /** Requires `Permission.SecurityTriage`. `POST /api/v1/ai/investigations/{id}/notes` */
  addNote(id: ID, body: string): Promise<AiNote>;
  /** Requires `Permission.ReportExport`. `GET /api/v1/ai/investigations/export` */
  export(params: QueryParams, format: ExportFormat): Promise<Blob>;
}

export interface AiFindingService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/ai/findings` */
  list(params?: QueryParams): Promise<Paginated<AiFinding>>;
  /** Requires `Permission.SecurityTriage`. `PATCH /api/v1/ai/findings/false-positive` */
  markFalsePositive(ids: ID[], value: boolean): Promise<void>;
  /** Requires `Permission.SecurityTriage`. `POST /api/v1/ai/findings/{id}/promote` */
  promoteToInvestigation(id: ID): Promise<AiInvestigation>;
}

export interface RootCauseService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/ai/investigations/{investigationId}/root-cause` */
  get(investigationId: ID): Promise<RootCauseAnalysis>;
  /** Requires `Permission.SecurityTriage`. `POST /api/v1/ai/investigations/{investigationId}/root-cause/regenerate` */
  regenerate(investigationId: ID): Promise<RootCauseAnalysis>;
}

export interface ThreatModelService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/ai/threat-models` */
  list(): Promise<ThreatModel[]>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/ai/threat-models/{id}` */
  getById(id: ID): Promise<ThreatModel>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/ai/threat-models/{id}/threats` */
  threats(id: ID, params?: QueryParams): Promise<Paginated<ModeledThreat>>;
}

export interface AttackChainService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/ai/attack-chains` */
  list(params?: QueryParams): Promise<Paginated<AttackChain>>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/ai/attack-chains/{id}` */
  getById(id: ID): Promise<AttackChain>;
}

export interface RecommendationService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/ai/recommendations` */
  list(params?: QueryParams): Promise<Paginated<AiRecommendation>>;
  /** Requires `Permission.FixApprove`. `PATCH /api/v1/ai/recommendations/{id}/approval` */
  setApproval(id: ID, status: import("../common").ApprovalStatus): Promise<AiRecommendation>;
  /** Requires `Permission.FixApply`. `PATCH /api/v1/ai/recommendations/{id}/verification/{itemId}` */
  toggleVerification(id: ID, itemId: ID, done: boolean): Promise<AiRecommendation>;
}

export interface RemediationPlanService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/ai/remediation-plans` */
  list(params?: QueryParams): Promise<Paginated<RemediationPlan>>;
  /** Requires `Permission.FixApprove`. `PATCH /api/v1/ai/remediation-plans/{id}/approval` */
  setApproval(id: ID, status: import("../common").ApprovalStatus): Promise<RemediationPlan>;
}

export interface RiskMatrixService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/ai/risk-matrix` */
  get(params?: QueryParams): Promise<RiskMatrix>;
}

export interface KnowledgeBaseService {
  /** Requires `Permission.SecurityRead`. `GET /api/v1/ai/knowledge` */
  list(params?: QueryParams): Promise<Paginated<KnowledgeArticle>>;
  /** Requires `Permission.SecurityRead`. `GET /api/v1/ai/knowledge/{id}` */
  getById(id: ID): Promise<KnowledgeArticle>;
  /** Requires `Permission.SecurityTriage`. `PATCH /api/v1/ai/knowledge/{id}/bookmark` */
  bookmark(id: ID, bookmarked: boolean): Promise<KnowledgeArticle>;
}

export interface DeveloperAssistantService {
  /** Requires `Permission.SecurityTriage`. `POST /api/v1/ai/developer-assistant/generate` */
  generate(investigationId: ID, kind: DeveloperArtifactKind): Promise<GeneratedArtifact>;
}

export interface ExecutiveAssistantService {
  /** Requires `Permission.SecurityRead`. `POST /api/v1/ai/executive-assistant/generate` */
  generate(investigationId: ID, kind: ExecutiveArtifactKind): Promise<GeneratedArtifact>;
}

export interface AiReportService {
  /** Requires `Permission.ReportRead`. `GET /api/v1/ai/reports` */
  definitions(): Promise<AiReportDefinition[]>;
  /** Requires `Permission.ReportExport`. `POST /api/v1/ai/reports/{id}/generate` */
  generate(id: ID, format: ExportFormat): Promise<Blob>;
}

export interface AiSettingsService {
  /** Requires `Permission.SettingsManage`. `GET /api/v1/ai/settings` */
  get(): Promise<AiSettings>;
  /** Requires `Permission.SettingsManage`. `PATCH /api/v1/ai/settings/providers/{id}` */
  toggleProvider(id: ID, enabled: boolean): Promise<AiSettings>;
  /** Requires `Permission.SettingsManage`. `PATCH /api/v1/ai/settings/thresholds` */
  updateThresholds(patch: Partial<AiSettings["thresholds"]>): Promise<AiSettings>;
}

export type { ConfidenceBand };
