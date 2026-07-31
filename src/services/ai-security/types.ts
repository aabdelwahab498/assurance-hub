/**
 * AI Security Intelligence — domain models and service contracts.
 *
 * INTERFACES ONLY. No implementation, no transport, no business logic.
 * Every model composes the Volume 2.5 shared primitives (`@/shared/types`,
 * `@/shared/enums`) so an ASP.NET Core API can satisfy these verbatim.
 */
import type {
  ApprovalStatus,
  ExportFormat,
  IssueStatus,
  Priority,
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

export const InvestigationStatus = {
  Queued: "queued",
  Analyzing: "analyzing",
  AwaitingReview: "awaiting-review",
  InRemediation: "in-remediation",
  Verifying: "verifying",
  Resolved: "resolved",
  Dismissed: "dismissed",
} as const;
export type InvestigationStatus = (typeof InvestigationStatus)[keyof typeof InvestigationStatus];

export const AnalysisKind = {
  RootCause: "root-cause",
  ThreatModel: "threat-model",
  AttackChain: "attack-chain",
  Recommendation: "recommendation",
  RiskScoring: "risk-scoring",
  Triage: "triage",
  FalsePositive: "false-positive",
} as const;
export type AnalysisKind = (typeof AnalysisKind)[keyof typeof AnalysisKind];

export const ConfidenceBand = {
  VeryHigh: "very-high",
  High: "high",
  Moderate: "moderate",
  Low: "low",
} as const;
export type ConfidenceBand = (typeof ConfidenceBand)[keyof typeof ConfidenceBand];

export const AttackChainStage = {
  InitialAccess: "initial-access",
  Execution: "execution",
  Persistence: "persistence",
  PrivilegeEscalation: "privilege-escalation",
  DefenseEvasion: "defense-evasion",
  CredentialAccess: "credential-access",
  Discovery: "discovery",
  LateralMovement: "lateral-movement",
  Collection: "collection",
  Exfiltration: "exfiltration",
  Impact: "impact",
} as const;
export type AttackChainStage = (typeof AttackChainStage)[keyof typeof AttackChainStage];

export const ThreatCategory = {
  Spoofing: "spoofing",
  Tampering: "tampering",
  Repudiation: "repudiation",
  InformationDisclosure: "information-disclosure",
  DenialOfService: "denial-of-service",
  ElevationOfPrivilege: "elevation-of-privilege",
} as const;
export type ThreatCategory = (typeof ThreatCategory)[keyof typeof ThreatCategory];

export const RiskDimension = {
  Business: "business",
  Technical: "technical",
  Operational: "operational",
  Compliance: "compliance",
} as const;
export type RiskDimension = (typeof RiskDimension)[keyof typeof RiskDimension];

export const KnowledgeSource = {
  Owasp: "owasp",
  Cwe: "cwe",
  Cvss: "cvss",
  Mitre: "mitre",
  Nist: "nist",
  Cis: "cis",
  InternalPolicy: "internal-policy",
  BestPractice: "best-practice",
} as const;
export type KnowledgeSource = (typeof KnowledgeSource)[keyof typeof KnowledgeSource];

export const AiTimelinePhase = {
  Finding: "finding",
  Validation: "validation",
  Investigation: "investigation",
  AiAnalysis: "ai-analysis",
  Recommendation: "recommendation",
  Approval: "approval",
  Implementation: "implementation",
  Verification: "verification",
  Resolved: "resolved",
} as const;
export type AiTimelinePhase = (typeof AiTimelinePhase)[keyof typeof AiTimelinePhase];

export const DeveloperArtifactKind = {
  DeveloperTask: "developer-task",
  BugReport: "bug-report",
  TechnicalExplanation: "technical-explanation",
  ImplementationNotes: "implementation-notes",
  TestingChecklist: "testing-checklist",
  RegressionChecklist: "regression-checklist",
  CommitMessage: "commit-message",
  PullRequestDescription: "pull-request-description",
} as const;
export type DeveloperArtifactKind =
  (typeof DeveloperArtifactKind)[keyof typeof DeveloperArtifactKind];

export const ExecutiveArtifactKind = {
  ExecutiveSummary: "executive-summary",
  ManagementReport: "management-report",
  RiskSummary: "risk-summary",
  BusinessImpact: "business-impact",
  PriorityRoadmap: "priority-roadmap",
  ComplianceSummary: "compliance-summary",
  PresentationReport: "presentation-report",
} as const;
export type ExecutiveArtifactKind =
  (typeof ExecutiveArtifactKind)[keyof typeof ExecutiveArtifactKind];

export const AiReportKind = {
  Investigation: "investigation",
  Executive: "executive",
  Developer: "developer",
  Risk: "risk",
  Compliance: "compliance",
} as const;
export type AiReportKind = (typeof AiReportKind)[keyof typeof AiReportKind];

/* ----------------------------------------------------------------- models */

export interface AiReference {
  id: ID;
  source: KnowledgeSource;
  code: string;
  title: string;
  url?: string;
  summary?: string;
}

export interface ConfidenceScore {
  value: number;
  band: ConfidenceBand;
  rationale?: string;
  modelId?: string;
}

export interface AffectedComponent {
  id: ID;
  name: string;
  kind: "service" | "module" | "endpoint" | "dependency" | "infrastructure" | "datastore";
  path?: string;
  repository?: string;
  owner?: string;
  severity: Severity;
}

export interface AffectedApi {
  id: ID;
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  path: string;
  service: string;
  authenticated: boolean;
  exposure: "public" | "partner" | "internal";
  severity: Severity;
}

export interface AiInvestigation extends AuditableEntity {
  key: string;
  title: string;
  summary: string;
  status: InvestigationStatus;
  priority: Priority;
  severity: Severity;
  risk: RiskLevel;
  confidence: ConfidenceScore;
  projectId: ID;
  projectName: string;
  repository: string;
  findingId: ID;
  findingKey: string;
  findingTitle: string;
  assignedTo?: string;
  reviewers: string[];
  pinned: boolean;
  falsePositiveLikelihood: number;
  tags: string[];
  affectedAssetIds: ID[];
  slaDueAt?: ISODateString;
}

export interface AiInvestigationDetail {
  investigation: AiInvestigation;
  technicalAnalysis: string;
  businessAnalysis: string;
  affectedAssets: { id: ID; name: string; type: string; environment: string; risk: RiskLevel }[];
  affectedComponents: AffectedComponent[];
  affectedApis: AffectedApi[];
  references: AiReference[];
  relatedInvestigationIds: ID[];
  notes: AiNote[];
}

export interface AiNote {
  id: ID;
  author: string;
  role: "security" | "developer" | "reviewer" | "ai";
  body: string;
  createdAt: ISODateString;
}

export interface AiActivity {
  id: ID;
  investigationId?: ID;
  actor: string;
  action: string;
  target: string;
  kind: AnalysisKind;
  createdAt: ISODateString;
}

export interface AiDashboardOverview {
  metrics: MetricCardModel[];
  riskDistribution: { level: RiskLevel; count: number }[];
  confidenceTrend: TimeSeriesPoint[];
  findingCategories: { category: string; count: number }[];
  investigationTimeline: TimeSeriesPoint[];
  recentActivity: AiActivity[];
}

export interface AiFinding extends AuditableEntity {
  key: string;
  title: string;
  category: string;
  severity: Severity;
  status: IssueStatus;
  confidence: ConfidenceScore;
  falsePositive: boolean;
  detectedBy: string;
  projectName: string;
  location: string;
  investigationId?: ID;
}

export interface RootCauseNode {
  id: ID;
  stage:
    | "finding"
    | "root-cause"
    | "contributing-factor"
    | "affected-component"
    | "affected-dependency"
    | "attack-vector"
    | "business-impact"
    | "recommended-strategy";
  title: string;
  detail: string;
  severity?: Severity;
  confidence?: number;
  children?: RootCauseNode[];
}

export interface RootCauseAnalysis {
  id: ID;
  investigationId: ID;
  generatedAt: ISODateString;
  confidence: ConfidenceScore;
  root: RootCauseNode;
  summary: string;
}

export interface ThreatActor {
  id: ID;
  name: string;
  motivation: string;
  capability: "low" | "moderate" | "high" | "nation-state";
  access: "external" | "partner" | "internal" | "privileged";
}

export interface TrustBoundary {
  id: ID;
  name: string;
  description: string;
  zones: string[];
  controls: string[];
}

export interface ThreatEntryPoint {
  id: ID;
  name: string;
  surface: string;
  authentication: string;
  exposure: "public" | "partner" | "internal";
  risk: RiskLevel;
}

export interface ModeledThreat {
  id: ID;
  title: string;
  category: ThreatCategory;
  likelihood: number;
  impact: number;
  risk: RiskLevel;
  assetId: ID;
  actorId: ID;
  mitigated: boolean;
}

export interface Mitigation {
  id: ID;
  threatId: ID;
  title: string;
  description: string;
  controlFamily: string;
  status: "planned" | "in-progress" | "implemented" | "verified";
  effectiveness: number;
  owner: string;
}

export interface SecurityControl {
  id: ID;
  name: string;
  framework: string;
  coverage: number;
  status: "effective" | "partial" | "gap";
}

export interface ThreatModel {
  id: ID;
  name: string;
  scope: string;
  updatedAt: ISODateString;
  assets: { id: ID; name: string; classification: string; risk: RiskLevel }[];
  boundaries: TrustBoundary[];
  actors: ThreatActor[];
  threats: ModeledThreat[];
  entryPoints: ThreatEntryPoint[];
  mitigations: Mitigation[];
  controls: SecurityControl[];
}

export interface AttackChainStep {
  id: ID;
  stage: AttackChainStage;
  technique: string;
  mitreId: string;
  description: string;
  likelihood: number;
  detected: boolean;
  blocked: boolean;
  evidenceIds: ID[];
}

export interface AttackChain extends AuditableEntity {
  name: string;
  investigationId: ID;
  summary: string;
  severity: Severity;
  risk: RiskLevel;
  confidence: ConfidenceScore;
  steps: AttackChainStep[];
}

export interface AiRecommendation extends AuditableEntity {
  investigationId: ID;
  title: string;
  recommendedFix: string;
  alternativeFix: string;
  complexity: "trivial" | "low" | "moderate" | "high" | "very-high";
  estimatedHours: number;
  priority: Priority;
  dependencies: string[];
  breakingChangeRisk: RiskLevel;
  regressionRisk: RiskLevel;
  verification: VerificationItem[];
  references: AiReference[];
  confidence: ConfidenceScore;
  approval: ApprovalStatus;
}

export interface VerificationItem {
  id: ID;
  label: string;
  detail?: string;
  done: boolean;
  owner?: string;
}

export interface RemediationPlan extends AuditableEntity {
  investigationId: ID;
  title: string;
  currentState: string;
  recommendedActions: { id: ID; title: string; detail: string; owner: string; priority: Priority }[];
  implementationChecklist: VerificationItem[];
  testingChecklist: VerificationItem[];
  approval: ApprovalStatus;
  developerNotes: string;
  securityNotes: string;
  verificationStatus: "not-started" | "in-progress" | "passed" | "failed";
  deploymentReadiness: number;
}

export interface RiskCell {
  likelihood: number;
  impact: number;
  count: number;
  investigationIds: ID[];
}

export interface RiskMatrix {
  cells: RiskCell[];
  dimensions: Record<RiskDimension, number>;
  overallScore: number;
  trend: TimeSeriesPoint[];
}

export interface GeneratedArtifact {
  id: ID;
  kind: DeveloperArtifactKind | ExecutiveArtifactKind;
  title: string;
  body: string;
  format: "markdown" | "text";
  generatedAt: ISODateString;
  confidence: ConfidenceScore;
  investigationId: ID;
}

export interface KnowledgeArticle extends AuditableEntity {
  source: KnowledgeSource;
  code: string;
  title: string;
  summary: string;
  body: string;
  tags: string[];
  url?: string;
  bookmarked: boolean;
}

export interface AiEvidence {
  id: ID;
  investigationId: ID;
  kind:
    | "request"
    | "response"
    | "headers"
    | "payload"
    | "log"
    | "screenshot"
    | "video"
    | "artifact"
    | "attachment";
  label: string;
  contentType: string;
  content: string;
  sizeBytes: number;
  capturedAt: ISODateString;
}

export interface AiTimelineEvent {
  id: ID;
  investigationId: ID;
  phase: AiTimelinePhase;
  title: string;
  detail: string;
  actor: string;
  occurredAt: ISODateString;
  state: "done" | "active" | "pending" | "failed";
}

export interface AiReportDefinition extends AuditableEntity {
  name: string;
  kind: AiReportKind;
  audience: string;
  formats: ExportFormat[];
  schedule?: string;
  lastGeneratedAt?: ISODateString;
  sections: string[];
}

export interface AiProviderConfig {
  id: ID;
  name: string;
  vendor: string;
  model: string;
  enabled: boolean;
  purpose: AnalysisKind[];
  maxTokens: number;
  temperature: number;
}

export interface PromptTemplate {
  id: ID;
  name: string;
  kind: AnalysisKind;
  body: string;
  version: string;
  updatedAt: ISODateString;
}

export interface AnalysisPolicy {
  id: ID;
  name: string;
  description: string;
  autoAnalyze: boolean;
  requireHumanReview: boolean;
  appliesTo: string[];
}

export interface AiThresholds {
  minConfidence: number;
  autoApproveConfidence: number;
  criticalRiskScore: number;
  highRiskScore: number;
}

export interface AiNotificationRule {
  id: ID;
  event: string;
  channels: ("email" | "slack" | "teams" | "webhook")[];
  enabled: boolean;
  recipients: string[];
}

export interface AiSettings {
  providers: AiProviderConfig[];
  prompts: PromptTemplate[];
  policies: AnalysisPolicy[];
  thresholds: AiThresholds;
  notificationRules: AiNotificationRule[];
  defaultReportIds: ID[];
}

export interface SavedView {
  id: ID;
  name: string;
  entity: string;
  params: QueryParams;
  shared: boolean;
}

/* --------------------------------------------------------------- contracts */

export interface AiDashboardService {
  getOverview(range?: "7d" | "30d" | "90d"): Promise<AiDashboardOverview>;
  metrics(): Promise<MetricCardModel[]>;
  recentActivity(limit?: number): Promise<AiActivity[]>;
}

export interface InvestigationService {
  list(params?: QueryParams): Promise<Paginated<AiInvestigation>>;
  getById(id: ID): Promise<AiInvestigation>;
  detail(id: ID): Promise<AiInvestigationDetail>;
  related(id: ID): Promise<AiInvestigation[]>;
  updateStatus(ids: ID[], status: InvestigationStatus): Promise<void>;
  assign(ids: ID[], assignee: string): Promise<void>;
  pin(id: ID, pinned: boolean): Promise<void>;
  addNote(id: ID, body: string): Promise<AiNote>;
  facets(): Promise<{ statuses: { value: string; count: number }[]; risks: { value: string; count: number }[] }>;
  savedViews(): Promise<SavedView[]>;
  saveView(view: Omit<SavedView, "id">): Promise<SavedView>;
  export(params: QueryParams, format: ExportFormat): Promise<Blob>;
}

export interface AiFindingService {
  list(params?: QueryParams): Promise<Paginated<AiFinding>>;
  markFalsePositive(ids: ID[], value: boolean): Promise<void>;
  promoteToInvestigation(id: ID): Promise<AiInvestigation>;
}

export interface RootCauseService {
  get(investigationId: ID): Promise<RootCauseAnalysis>;
  regenerate(investigationId: ID): Promise<RootCauseAnalysis>;
}

export interface ThreatModelService {
  list(): Promise<ThreatModel[]>;
  get(id: ID): Promise<ThreatModel>;
  heatmap(id: ID): Promise<RiskCell[]>;
}

export interface AttackChainService {
  list(params?: QueryParams): Promise<Paginated<AttackChain>>;
  get(id: ID): Promise<AttackChain>;
  byInvestigation(investigationId: ID): Promise<AttackChain[]>;
}

export interface RecommendationService {
  list(params?: QueryParams): Promise<Paginated<AiRecommendation>>;
  get(id: ID): Promise<AiRecommendation>;
  byInvestigation(investigationId: ID): Promise<AiRecommendation[]>;
  setApproval(id: ID, status: ApprovalStatus): Promise<AiRecommendation>;
  toggleVerification(id: ID, itemId: ID, done: boolean): Promise<AiRecommendation>;
}

export interface AiRemediationService {
  list(params?: QueryParams): Promise<Paginated<RemediationPlan>>;
  get(id: ID): Promise<RemediationPlan>;
  setApproval(id: ID, status: ApprovalStatus): Promise<RemediationPlan>;
  updateNotes(id: ID, notes: { developerNotes?: string; securityNotes?: string }): Promise<RemediationPlan>;
  toggleChecklistItem(id: ID, listId: "implementation" | "testing", itemId: ID, done: boolean): Promise<RemediationPlan>;
}

export interface RiskMatrixService {
  get(params?: QueryParams): Promise<RiskMatrix>;
  cellInvestigations(likelihood: number, impact: number): Promise<AiInvestigation[]>;
}

export interface DeveloperAssistantService {
  generate(investigationId: ID, kind: DeveloperArtifactKind): Promise<GeneratedArtifact>;
  history(investigationId: ID): Promise<GeneratedArtifact[]>;
}

export interface ExecutiveAssistantService {
  generate(investigationId: ID, kind: ExecutiveArtifactKind): Promise<GeneratedArtifact>;
  history(investigationId: ID): Promise<GeneratedArtifact[]>;
}

export interface KnowledgeService {
  list(params?: QueryParams): Promise<Paginated<KnowledgeArticle>>;
  get(id: ID): Promise<KnowledgeArticle>;
  bookmarks(): Promise<KnowledgeArticle[]>;
  toggleBookmark(id: ID, value: boolean): Promise<KnowledgeArticle>;
  sources(): Promise<{ source: KnowledgeSource; count: number }[]>;
}

export interface EvidenceExplorerService {
  list(investigationId: ID, params?: QueryParams): Promise<Paginated<AiEvidence>>;
  get(id: ID): Promise<AiEvidence>;
  timeline(investigationId: ID): Promise<AiTimelineEvent[]>;
}

export interface AiTimelineService {
  list(investigationId: ID): Promise<AiTimelineEvent[]>;
  phases(): Promise<{ phase: AiTimelinePhase; label: string }[]>;
}

export interface AiReportService {
  definitions(): Promise<AiReportDefinition[]>;
  generate(id: ID, format: ExportFormat): Promise<Blob>;
}

export interface AiSettingsService {
  get(): Promise<AiSettings>;
  updateThresholds(thresholds: Partial<AiThresholds>): Promise<AiThresholds>;
  toggleProvider(id: ID, enabled: boolean): Promise<AiProviderConfig>;
  toggleNotificationRule(id: ID, enabled: boolean): Promise<AiNotificationRule>;
}

/** Registry augmentation — AI services resolve through the shared registry. */
declare module "@/shared/services/contracts" {
  interface SharedServiceMap {
    aiDashboardService: AiDashboardService;
    investigationService: InvestigationService;
    aiFindingService: AiFindingService;
    rootCauseService: RootCauseService;
    threatModelService: ThreatModelService;
    attackChainService: AttackChainService;
    aiRecommendationService: RecommendationService;
    aiRemediationService: AiRemediationService;
    riskMatrixService: RiskMatrixService;
    developerAssistantService: DeveloperAssistantService;
    executiveAssistantService: ExecutiveAssistantService;
    knowledgeService: KnowledgeService;
    evidenceExplorerService: EvidenceExplorerService;
    aiTimelineService: AiTimelineService;
    aiReportService: AiReportService;
    aiSettingsService: AiSettingsService;
  }
}
