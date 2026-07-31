/** Automation module — DTOs for API request/response payloads. */
import type { ID } from "../common";
import type { AiGenerationSource, AiGenerationKind } from "./models";
import type { RunnerEngine, ScheduleCadence, TriggerKind } from "./enums";

export interface CreateSuiteRequest {
  name: string;
  description: string;
  projectId: ID;
  priority: string;
  status: string;
  owner: string;
  runner: RunnerEngine;
  tags: string[];
}

export interface UpdateSuiteRequest {
  id: ID;
  patch: Partial<CreateSuiteRequest>;
}

export interface CreateCaseRequest {
  suiteId: ID;
  title: string;
  description: string;
}

export interface UpdateCaseRequest {
  id: ID;
  patch: Record<string, unknown>;
}

export interface StartRunRequest {
  suiteIds: ID[];
  environmentId: ID;
  browserIds: ID[];
  deviceIds?: ID[];
  runner: RunnerEngine;
  trigger: TriggerKind;
  parallelism: number;
  retryFailed: boolean;
}

export interface CancelRunRequest {
  runId: ID;
  reason?: string;
}

export interface RetryRunRequest {
  runId: ID;
  onlyFailed: boolean;
}

export interface CompareRunsRequest {
  baselineRunId: ID;
  candidateRunId: ID;
}

export interface ReorderQueueRequest {
  itemId: ID;
  position: number;
}

export interface CreateScheduleRequest {
  name: string;
  suiteId: ID;
  cadence: ScheduleCadence;
  cronExpression: string;
  timezone: string;
  environmentId: ID;
  browserIds: ID[];
  enabled: boolean;
}

export interface UpdateScheduleRequest {
  id: ID;
  patch: Partial<CreateScheduleRequest>;
}

export interface CreateEnvironmentRequest {
  name: string;
  kind: string;
  baseUrl: string;
  apiUrl: string;
  concurrencyLimit: number;
}

export interface UpdateEnvironmentRequest {
  id: ID;
  patch: Partial<CreateEnvironmentRequest>;
}

export interface GenerateAiTestsRequest {
  source: AiGenerationSource;
  input: string;
  kinds: AiGenerationKind[];
  targetSuiteId?: ID;
  runner: RunnerEngine;
  maxCases: number;
}

export interface ApplyAiSuggestionRequest {
  suggestionId: ID;
}

export interface GenerateAutomationReportRequest {
  type: string;
  scope: string;
  format: string;
}
