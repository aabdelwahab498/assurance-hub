/** AI Security Intelligence — domain models. */
import type { ApprovalStatus, AuditableEntity, ExportFormat, ID, ISODateString, IssueStatus, Priority, RiskLevel, Severity, TimeSeriesPoint } from "../common";
import type { AiReportKind, AiTimelinePhase, AnalysisKind, AttackChainStage, ConfidenceBand, DeveloperArtifactKind, ExecutiveArtifactKind, InvestigationStatus, KnowledgeSource, RiskDimension, ThreatCategory } from "./enums";

export interface AiReference { id: ID; source: KnowledgeSource; code: string; title: string; url?: string; summary?: string; }
export interface ConfidenceScore { value: number; band: ConfidenceBand; rationale?: string; modelId?: string; }
export interface AffectedComponent { id: ID; name: string; kind: "service" | "module" | "endpoint" | "dependency" | "infrastructure" | "datastore"; path?: string; repository?: string; owner?: string; severity: Severity; }
export interface AffectedApi { id: ID; method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"; path: string; service: string; authenticated: boolean; exposure: "public" | "partner" | "internal"; severity: Severity; }

export interface AiInvestigation extends AuditableEntity {
  key: string; title: string; summary: string; status: InvestigationStatus; priority: Priority; severity: Severity; risk: RiskLevel;
  confidence: ConfidenceScore; projectId: ID; projectName: string; repository: string; findingId: ID; findingKey: string; findingTitle: string;
  assignedTo?: string; reviewers: string[]; pinned: boolean; falsePositiveLikelihood: number; tags: string[]; affectedAssetIds: ID[]; slaDueAt?: ISODateString;
}

export interface AiNote { id: ID; author: string; role: "security" | "developer" | "reviewer" | "ai"; body: string; createdAt: ISODateString; }

export interface AiInvestigationDetail {
  investigation: AiInvestigation; technicalAnalysis: string; businessAnalysis: string;
  affectedAssets: { id: ID; name: string; type: string; environment: string; risk: RiskLevel }[];
  affectedComponents: AffectedComponent[]; affectedApis: AffectedApi[]; references: AiReference[];
  relatedInvestigationIds: ID[]; notes: AiNote[];
}

export interface AiActivity { id: ID; investigationId?: ID; actor: string; action: string; target: string; kind: AnalysisKind; createdAt: ISODateString; }

export interface AiDashboardOverview {
  riskDistribution: { level: RiskLevel; count: number }[]; confidenceTrend: TimeSeriesPoint[];
  findingCategories: { category: string; count: number }[]; investigationTimeline: TimeSeriesPoint[]; recentActivity: AiActivity[];
}

export interface AiFinding extends AuditableEntity {
  key: string; title: string; category: string; severity: Severity; status: IssueStatus; confidence: ConfidenceScore;
  falsePositive: boolean; detectedBy: string; projectName: string; location: string; investigationId?: ID;
}

export interface RootCauseNode {
  id: ID; stage: "finding" | "root-cause" | "contributing-factor" | "affected-component" | "affected-dependency" | "attack-vector" | "business-impact" | "recommended-strategy";
  title: string; detail: string; severity?: Severity; confidence?: number; children?: RootCauseNode[];
}
export interface RootCauseAnalysis { id: ID; investigationId: ID; generatedAt: ISODateString; confidence: ConfidenceScore; root: RootCauseNode; summary: string; }

export interface ThreatActor { id: ID; name: string; motivation: string; capability: "low" | "moderate" | "high" | "nation-state"; access: "external" | "partner" | "internal" | "privileged"; }
export interface TrustBoundary { id: ID; name: string; description: string; zones: string[]; controls: string[]; }
export interface ThreatEntryPoint { id: ID; name: string; surface: string; authentication: string; exposure: "public" | "partner" | "internal"; risk: RiskLevel; }
export interface ModeledThreat { id: ID; title: string; category: ThreatCategory; likelihood: number; impact: number; risk: RiskLevel; assetId: ID; actorId: ID; mitigated: boolean; }
export interface Mitigation { id: ID; threatId: ID; title: string; description: string; controlFamily: string; status: "planned" | "in-progress" | "implemented" | "verified"; effectiveness: number; owner: string; }
export interface SecurityControl { id: ID; name: string; framework: string; coverage: number; status: "effective" | "partial" | "gap"; }
export interface ThreatModel {
  id: ID; name: string; scope: string; updatedAt: ISODateString; assets: { id: ID; name: string; classification: string; risk: RiskLevel }[];
  boundaries: TrustBoundary[]; actors: ThreatActor[]; threats: ModeledThreat[]; entryPoints: ThreatEntryPoint[]; mitigations: Mitigation[]; controls: SecurityControl[];
}

export interface AttackChainStep { id: ID; stage: AttackChainStage; technique: string; mitreId: string; description: string; likelihood: number; detected: boolean; blocked: boolean; evidenceIds: ID[]; }
export interface AttackChain extends AuditableEntity { name: string; investigationId: ID; summary: string; severity: Severity; risk: RiskLevel; confidence: ConfidenceScore; steps: AttackChainStep[]; }

export interface VerificationItem { id: ID; label: string; detail?: string; done: boolean; owner?: string; }
export interface AiRecommendation extends AuditableEntity {
  investigationId: ID; title: string; recommendedFix: string; alternativeFix: string; complexity: "trivial" | "low" | "moderate" | "high" | "very-high";
  estimatedHours: number; priority: Priority; dependencies: string[]; breakingChangeRisk: RiskLevel; regressionRisk: RiskLevel;
  verification: VerificationItem[]; references: AiReference[]; confidence: ConfidenceScore; approval: ApprovalStatus;
}

export interface RemediationPlan extends AuditableEntity {
  investigationId: ID; title: string; currentState: string;
  recommendedActions: { id: ID; title: string; detail: string; owner: string; priority: Priority }[];
  implementationChecklist: VerificationItem[]; testingChecklist: VerificationItem[]; approval: ApprovalStatus;
  developerNotes: string; securityNotes: string; verificationStatus: "not-started" | "in-progress" | "passed" | "failed"; deploymentReadiness: number;
}

export interface RiskCell { likelihood: number; impact: number; count: number; investigationIds: ID[]; }
export interface RiskMatrix { cells: RiskCell[]; dimensions: Record<RiskDimension, number>; overallScore: number; trend: TimeSeriesPoint[]; }

export interface GeneratedArtifact {
  id: ID; kind: DeveloperArtifactKind | ExecutiveArtifactKind; title: string; body: string; format: "markdown" | "text";
  generatedAt: ISODateString; confidence: ConfidenceScore; investigationId: ID;
}

export interface KnowledgeArticle extends AuditableEntity { source: KnowledgeSource; code: string; title: string; summary: string; body: string; tags: string[]; url?: string; bookmarked: boolean; }

export interface AiEvidence {
  id: ID; investigationId: ID; kind: "request" | "response" | "headers" | "payload" | "log" | "screenshot" | "video" | "artifact" | "attachment";
  label: string; contentType: string; content: string; sizeBytes: number; capturedAt: ISODateString;
}

export interface AiTimelineEvent { id: ID; investigationId: ID; phase: AiTimelinePhase; title: string; detail: string; actor: string; occurredAt: ISODateString; state: "done" | "active" | "pending" | "failed"; }

export interface AiReportDefinition extends AuditableEntity { name: string; kind: AiReportKind; audience: string; formats: ExportFormat[]; schedule?: string; lastGeneratedAt?: ISODateString; sections: string[]; }

export interface AiProviderConfig { id: ID; name: string; vendor: string; model: string; enabled: boolean; purpose: AnalysisKind[]; maxTokens: number; temperature: number; }
export interface PromptTemplate { id: ID; name: string; kind: AnalysisKind; body: string; version: string; updatedAt: ISODateString; }
export interface AnalysisPolicy { id: ID; name: string; description: string; autoAnalyze: boolean; requireHumanReview: boolean; appliesTo: string[]; }
export interface AiThresholds { minConfidence: number; autoApproveConfidence: number; criticalRiskScore: number; highRiskScore: number; }
export interface AiNotificationRule { id: ID; event: string; channels: ("email" | "slack" | "teams" | "webhook")[]; enabled: boolean; recipients: string[]; }
export interface AiSettings { providers: AiProviderConfig[]; prompts: PromptTemplate[]; policies: AnalysisPolicy[]; thresholds: AiThresholds; notificationRules: AiNotificationRule[]; defaultReportIds: ID[]; }
export interface SavedView { id: ID; name: string; entity: string; params: unknown; shared: boolean; }
