/**
 * AI Home Experience — service contracts.
 *
 * The Home page is a guidance surface: it never owns business data, it reads
 * a personalized context and returns navigation intents into existing modules.
 * Swap the in-memory adapter for an HTTP adapter without touching the UI.
 */
import type { UserRole } from "@/shared/enums";

export type HomePersona = "new" | "returning" | "developer" | "qa" | "security" | "executive" | "admin";

export type SignalKind =
  | "first-visit"
  | "returning"
  | "active-scan"
  | "unresolved-issues"
  | "remediation"
  | "release-pending";

export interface HomeSignal {
  id: string;
  kind: SignalKind;
  title: string;
  message: string;
  /** 0–100 when the signal carries progress. */
  progress?: number;
  tone: "info" | "success" | "warning" | "critical" | "muted";
  actionLabel: string;
  actionHref: string;
  metrics?: { label: string; value: string; tone?: "critical" | "high" | "medium" | "low" }[];
}

export interface QuickPrompt {
  id: string;
  label: string;
  description: string;
  icon: string;
  href: string;
  category: "analysis" | "testing" | "security" | "growth" | "delivery";
  comingSoon?: boolean;
}

export interface MissionCard {
  id: string;
  title: string;
  purpose: string;
  href: string;
  icon: string;
  accent: "primary" | "info" | "success" | "warning" | "critical";
  metricLabel: string;
  metricValue: string;
}

export interface HomeRecommendation {
  id: string;
  title: string;
  detail: string;
  impactLabel: string;
  impactValue: string;
  severity: "critical" | "high" | "medium" | "low";
  actionLabel: string;
  actionHref: string;
  module: string;
}

export interface HealthDimension {
  id: string;
  label: string;
  score: number;
  delta: number;
  trend: number[];
}

export interface ProductHealth {
  overall: number;
  overallDelta: number;
  updatedAt: string;
  dimensions: HealthDimension[];
}

export interface RecentWorkItem {
  id: string;
  kind: "website" | "scan" | "report" | "project";
  title: string;
  subtitle: string;
  href: string;
  updatedAt: string;
  status: "healthy" | "running" | "attention" | "failed";
  pinned: boolean;
}

export interface LearningCard {
  id: string;
  title: string;
  summary: string;
  readingMinutes: number;
  topic: string;
  href: string;
}

export interface HomeContext {
  userName: string;
  role: UserRole;
  persona: HomePersona;
  greeting: string;
  copilotMessage: string;
  organization: string;
  signals: HomeSignal[];
}

export type MissionStageState = "pending" | "running" | "done" | "failed";

export interface MissionStage {
  id: string;
  label: string;
  description: string;
  state: MissionStageState;
  progress: number;
  logs: string[];
}

export interface Mission {
  id: string;
  target: string;
  startedAt: string;
  status: "running" | "completed" | "failed";
  progress: number;
  etaSeconds: number;
  currentStageId: string;
  stages: MissionStage[];
  resultHref: string;
}

export interface HomeService {
  getContext(persona?: HomePersona): Promise<HomeContext>;
  getQuickPrompts(): Promise<QuickPrompt[]>;
  getMissionCards(): Promise<MissionCard[]>;
  getRecommendations(): Promise<HomeRecommendation[]>;
  getProductHealth(): Promise<ProductHealth>;
  getRecentWork(): Promise<RecentWorkItem[]>;
  togglePinned(id: string, pinned: boolean): Promise<RecentWorkItem>;
  getLearningCards(): Promise<LearningCard[]>;
  startAnalysis(target: string): Promise<Mission>;
  getMission(id: string): Promise<Mission>;
  cancelMission(id: string): Promise<Mission>;
}

/* ------------------------------------------------------------------ */
/* AI Suggested Actions — Action Launcher contracts                    */
/* ------------------------------------------------------------------ */

/** Live badge state rendered on every suggested-action card. */
export type ActionStatus = "ready" | "running" | "attention" | "completed";

export type ActionMode = "wizard" | "launch" | "resume" | "navigate";

/** Where an executed action lands, including tab/filter context. */
export interface ActionTarget {
  href: string;
  search?: Record<string, string>;
}

export interface ActionOutcome {
  actionId: string;
  mode: ActionMode;
  title: string;
  message: string;
  target: ActionTarget;
}

export interface SuggestedAction {
  id: string;
  label: string;
  description: string;
  icon: string;
  category: QuickPrompt["category"];
  status: ActionStatus;
  statusDetail: string;
  contextLabel: string;
  /** Lower sorts first. */
  priority: number;
  /** False when the action first requires a connector or import step. */
  available: boolean;
}

/** Projection of the user's workspace the dispatcher reasons over. */
export interface WorkspaceState {
  hasProject: boolean;
  projectCount: number;
  activeProjectId: string | null;
  activeProjectName: string | null;
  activeScan: { id: string; module: string; label: string; progress: number } | null;
  runningAutomationRunId: string | null;
  criticalFindings: number;
  highFindings: number;
  accessibilityIssues: number;
  seoIssues: number;
  performanceIssues: number;
  remediationProgress: number;
  releaseReadiness: number;
  lastReportAt: string | null;
  latestReportReady: boolean;
}

export interface ActionDispatcherService {
  getWorkspaceState(): Promise<WorkspaceState>;
  getSuggestedActions(): Promise<SuggestedAction[]>;
  /** Resolves the action against live workspace state and returns the outcome. */
  dispatch(actionId: string): Promise<ActionOutcome>;
}
