/**
 * Mission aggregate: orchestrates Project -> Scan -> Finding -> Fix ->
 * Verification -> Release. Derived from src/services/home/{types,actions}.ts.
 */
import type { ID, ISODateString } from "../common/primitives";
import type { MissionStageState, MissionStatus, ActionMode, ActionStatus } from "./enums";

export interface MissionStage {
  id: ID;
  label: string;
  description: string;
  state: MissionStageState;
  progress: number;
  logs: string[];
}

/** Mission aggregate root — the cross-module orchestration unit. */
export interface Mission {
  id: ID;
  tenantId: ID;
  workspaceId: ID;
  projectId?: ID;
  target: string;
  startedAt: ISODateString;
  status: MissionStatus;
  progress: number;
  etaSeconds: number;
  currentStageId: string;
  stages: MissionStage[];
  scanIds: ID[];
  findingIds: ID[];
  remediationIds: ID[];
  resultHref: string;
}

export interface WorkspaceSnapshot {
  hasProject: boolean;
  projectCount: number;
  activeProjectId: ID | null;
  activeProjectName: string | null;
  activeScan: { id: ID; module: string; label: string; progress: number } | null;
  runningAutomationRunId: ID | null;
  criticalFindings: number;
  highFindings: number;
  remediationProgress: number;
  releaseReadiness: number;
  lastReportAt: ISODateString | null;
  latestReportReady: boolean;
}

export interface ActionTarget {
  href: string;
  search?: Record<string, string>;
}

export interface SuggestedAction {
  id: ID;
  label: string;
  description: string;
  category: "analysis" | "testing" | "security" | "growth" | "delivery";
  status: ActionStatus;
  statusDetail: string;
  contextLabel: string;
  priority: number;
  available: boolean;
}

export interface ActionOutcome {
  actionId: ID;
  mode: ActionMode;
  title: string;
  message: string;
  target: ActionTarget;
}
