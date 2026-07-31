/** Automation module — write-side commands. */
import type { Command, ID } from "../common";
import type { AiGenerationKind, AiGenerationSource, TestCaseInput, TestSuiteInput } from "./models";
import type { RunnerEngine, ScheduleCadence, TriggerKind } from "./enums";

export type CreateSuiteCommand = Command<"automation.suite.create", { input: TestSuiteInput }>;
export type UpdateSuiteCommand = Command<"automation.suite.update", { id: ID; patch: Partial<TestSuiteInput> }>;
export type DeleteSuiteCommand = Command<"automation.suite.delete", { id: ID }>;

export type CreateCaseCommand = Command<"automation.case.create", { input: TestCaseInput }>;
export type UpdateCaseCommand = Command<"automation.case.update", { id: ID; patch: Partial<TestCaseInput> }>;
export type DeleteCaseCommand = Command<"automation.case.delete", { id: ID }>;
export type DuplicateCaseCommand = Command<"automation.case.duplicate", { id: ID }>;

export type CreatePlanCommand = Command<
  "automation.plan.create",
  { name: string; description: string; milestone: string; suiteIds: ID[]; environmentId: ID; browserIds: ID[]; deviceIds: ID[]; startsAt: string; endsAt: string }
>;
export type UpdatePlanCommand = Command<"automation.plan.update", { id: ID; patch: Record<string, unknown> }>;
export type DeletePlanCommand = Command<"automation.plan.delete", { id: ID }>;

export type StartRunCommand = Command<
  "automation.run.start",
  {
    suiteIds: ID[];
    environmentId: ID;
    browserIds: ID[];
    deviceIds?: ID[];
    runner: RunnerEngine;
    trigger: TriggerKind;
    parallelism: number;
    retryFailed: boolean;
  }
>;
export type CancelRunCommand = Command<"automation.run.cancel", { runId: ID; reason?: string }>;
export type RetryRunCommand = Command<"automation.run.retry", { runId: ID; onlyFailed: boolean }>;

export type ReorderQueueCommand = Command<"automation.queue.reorder", { itemId: ID; position: number }>;
export type RemoveFromQueueCommand = Command<"automation.queue.remove", { itemId: ID }>;

export type CreateScheduleCommand = Command<
  "automation.schedule.create",
  {
    name: string;
    suiteId: ID;
    cadence: ScheduleCadence;
    cronExpression: string;
    timezone: string;
    environmentId: ID;
    browserIds: ID[];
    enabled: boolean;
  }
>;
export type UpdateScheduleCommand = Command<"automation.schedule.update", { id: ID; patch: Record<string, unknown> }>;
export type DeleteScheduleCommand = Command<"automation.schedule.delete", { id: ID }>;
export type ToggleScheduleCommand = Command<"automation.schedule.toggle", { id: ID; enabled: boolean }>;

export type CreateEnvironmentCommand = Command<
  "automation.environment.create",
  { name: string; kind: string; baseUrl: string; apiUrl: string; concurrencyLimit: number }
>;
export type UpdateEnvironmentCommand = Command<
  "automation.environment.update",
  { id: ID; patch: Record<string, unknown> }
>;
export type DeleteEnvironmentCommand = Command<"automation.environment.delete", { id: ID }>;

export type RegisterBrowserCommand = Command<"automation.browser.register", { engine: string; label: string; version: string }>;
export type RemoveBrowserCommand = Command<"automation.browser.remove", { id: ID }>;

export type RegisterDeviceCommand = Command<"automation.device.register", { kind: string; name: string; os: string; osVersion: string }>;
export type RemoveDeviceCommand = Command<"automation.device.remove", { id: ID }>;

export type DeleteArtifactCommand = Command<"automation.artifact.delete", { id: ID }>;

export type GenerateAiTestsCommand = Command<
  "automation.ai.generate",
  { source: AiGenerationSource; input: string; kinds: AiGenerationKind[]; targetSuiteId?: ID; runner: RunnerEngine; maxCases: number }
>;
export type ApplyAiSuggestionCommand = Command<"automation.ai.applySuggestion", { suggestionId: ID }>;
export type DismissAiSuggestionCommand = Command<"automation.ai.dismissSuggestion", { suggestionId: ID }>;

export type GenerateAutomationReportCommand = Command<
  "automation.report.generate",
  { type: string; scope: string; format: string }
>;
export type DeleteAutomationReportCommand = Command<"automation.report.delete", { id: ID }>;

export type UpdateAutomationSettingsCommand = Command<
  "automation.settings.update",
  { patch: Record<string, unknown> }
>;

export type AutomationCommand =
  | CreateSuiteCommand
  | UpdateSuiteCommand
  | DeleteSuiteCommand
  | CreateCaseCommand
  | UpdateCaseCommand
  | DeleteCaseCommand
  | DuplicateCaseCommand
  | CreatePlanCommand
  | UpdatePlanCommand
  | DeletePlanCommand
  | StartRunCommand
  | CancelRunCommand
  | RetryRunCommand
  | ReorderQueueCommand
  | RemoveFromQueueCommand
  | CreateScheduleCommand
  | UpdateScheduleCommand
  | DeleteScheduleCommand
  | ToggleScheduleCommand
  | CreateEnvironmentCommand
  | UpdateEnvironmentCommand
  | DeleteEnvironmentCommand
  | RegisterBrowserCommand
  | RemoveBrowserCommand
  | RegisterDeviceCommand
  | RemoveDeviceCommand
  | DeleteArtifactCommand
  | GenerateAiTestsCommand
  | ApplyAiSuggestionCommand
  | DismissAiSuggestionCommand
  | GenerateAutomationReportCommand
  | DeleteAutomationReportCommand
  | UpdateAutomationSettingsCommand;
