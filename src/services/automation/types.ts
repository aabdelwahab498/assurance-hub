/**
 * Automation Center service contracts (Volume 2).
 *
 * Backend-agnostic. These types are the ONLY thing automation UI depends on.
 * An ASP.NET Core API will fulfil them in Volume 6 without any UI refactor.
 */
import type { ISODateString } from "../types";

/* ------------------------------------------------------------------ */
/* Shared enums                                                        */
/* ------------------------------------------------------------------ */

export type TestPriority = "critical" | "high" | "medium" | "low";
export type TestStatus = "active" | "draft" | "archived" | "deprecated";
export type AutomationStatus = "automated" | "semi-automated" | "manual" | "not-automated";
export type ResultStatus = "passed" | "failed" | "blocked" | "skipped" | "flaky" | "running";

export type ExecutionState =
  | "queued"
  | "starting"
  | "running"
  | "waiting"
  | "retrying"
  | "completed"
  | "failed"
  | "cancelled";

export type EnvironmentKind = "development" | "testing" | "staging" | "production";
export type BrowserEngine = "chrome" | "edge" | "firefox" | "safari";
export type DeviceKind = "android" | "iphone" | "ipad" | "samsung" | "pixel" | "custom";
export type ViewportClass = "desktop" | "tablet" | "mobile" | "custom";
export type TriggerKind = "manual" | "schedule" | "git-push" | "pull-request" | "api";
export type ScheduleCadence = "daily" | "weekly" | "monthly" | "cron";

/** Frontend-ready runner integrations. No runner is invoked from the client. */
export type RunnerEngine =
  | "playwright"
  | "selenium"
  | "cypress"
  | "appium"
  | "k6"
  | "jmeter"
  | "postman"
  | "newman";

export type ArtifactKind =
  | "screenshot"
  | "video"
  | "console-log"
  | "network-log"
  | "har"
  | "download"
  | "upload";

export type ExportFormat = "pdf" | "excel" | "csv";

/* ------------------------------------------------------------------ */
/* Test steps                                                          */
/* ------------------------------------------------------------------ */

export type StepAction =
  | "open-url"
  | "click"
  | "double-click"
  | "right-click"
  | "hover"
  | "type"
  | "upload-file"
  | "download-file"
  | "wait"
  | "delay"
  | "assert-text"
  | "assert-element"
  | "assert-url"
  | "assert-title"
  | "assert-visibility"
  | "assert-enabled"
  | "scroll"
  | "drag-drop"
  | "press-key"
  | "execute-javascript"
  | "take-screenshot"
  | "record-video"
  | "api-request"
  | "database-validation"
  | "email-validation";

export type LocatorStrategy =
  | "css"
  | "xpath"
  | "test-id"
  | "role"
  | "text"
  | "label"
  | "accessibility-id";

export interface StepAssertion {
  id: string;
  type: "equals" | "contains" | "matches" | "greater-than" | "less-than" | "exists" | "not-exists";
  target: string;
  expected: string;
  negate?: boolean;
}

export interface StepCondition {
  id: string;
  when: string;
  operator: "is-true" | "is-false" | "equals" | "not-equals";
  value?: string;
}

export interface StepLoop {
  kind: "count" | "for-each" | "while";
  count?: number;
  collection?: string;
  condition?: string;
}

export interface TestStep {
  id: string;
  order: number;
  action: StepAction;
  description: string;
  target?: string;
  locator?: { strategy: LocatorStrategy; value: string };
  value?: string;
  expectedResult?: string;
  screenshot: boolean;
  retry: number;
  timeoutMs: number;
  delayMs: number;
  assertions: StepAssertion[];
  variables: Record<string, string>;
  conditions: StepCondition[];
  loop?: StepLoop;
  disabled?: boolean;
}

/* ------------------------------------------------------------------ */
/* Test case / suite / plan                                            */
/* ------------------------------------------------------------------ */

export interface TestAttachment {
  id: string;
  name: string;
  sizeBytes: number;
  contentType: string;
  url: string;
}

export interface CustomField {
  id: string;
  key: string;
  label: string;
  value: string;
  type: "text" | "number" | "select" | "boolean";
}

export interface TestCase {
  id: string;
  key: string;
  suiteId: string;
  title: string;
  description: string;
  priority: TestPriority;
  status: TestStatus;
  category: string;
  module: string;
  feature: string;
  tags: string[];
  preconditions: string[];
  expectedResults: string[];
  attachments: TestAttachment[];
  steps: TestStep[];
  customFields: CustomField[];
  estimatedDurationSeconds: number;
  automationStatus: AutomationStatus;
  runner: RunnerEngine;
  owner: string;
  lastResult: ResultStatus;
  flaky: boolean;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface TestSuite {
  id: string;
  key: string;
  name: string;
  description: string;
  projectId: string;
  status: TestStatus;
  priority: TestPriority;
  owner: string;
  tags: string[];
  runner: RunnerEngine;
  caseCount: number;
  executionCount: number;
  successRate: number;
  averageDurationSeconds: number;
  lastExecutedAt: ISODateString;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface TestPlan {
  id: string;
  name: string;
  description: string;
  milestone: string;
  suiteIds: string[];
  environmentId: string;
  browserIds: string[];
  deviceIds: string[];
  status: "planned" | "in-progress" | "completed" | "on-hold";
  coverage: number;
  ownerName: string;
  startsAt: ISODateString;
  endsAt: ISODateString;
}

/* ------------------------------------------------------------------ */
/* Execution                                                           */
/* ------------------------------------------------------------------ */

export interface ExecutionLogEntry {
  id: string;
  timestamp: ISODateString;
  level: "debug" | "info" | "warn" | "error";
  source: string;
  message: string;
}

export interface ExecutionTimelineEvent {
  id: string;
  state: ExecutionState;
  label: string;
  detail?: string;
  at: ISODateString;
  durationMs?: number;
}

export interface ExecutionStepResult {
  stepId: string;
  order: number;
  action: StepAction;
  description: string;
  status: ResultStatus;
  durationMs: number;
  screenshotUrl?: string;
  error?: string;
}

export interface ExecutionResources {
  cpuPercent: number;
  memoryMb: number;
  memoryLimitMb: number;
  networkKbps: number;
}

export interface TestRun {
  id: string;
  number: number;
  suiteId: string;
  suiteName: string;
  planId?: string;
  projectId: string;
  state: ExecutionState;
  trigger: TriggerKind;
  triggeredBy: string;
  runner: RunnerEngine;
  environmentId: string;
  environmentName: string;
  browserId: string;
  browserLabel: string;
  deviceId?: string;
  branch: string;
  commitSha: string;
  totals: {
    total: number;
    passed: number;
    failed: number;
    blocked: number;
    skipped: number;
    flaky: number;
  };
  progressPercent: number;
  currentStep?: string;
  startedAt: ISODateString;
  finishedAt?: ISODateString;
  durationMs: number;
  resources: ExecutionResources;
  artifactCount: number;
}

export interface ExecutionDetail {
  run: TestRun;
  logs: ExecutionLogEntry[];
  timeline: ExecutionTimelineEvent[];
  steps: ExecutionStepResult[];
  artifacts: Artifact[];
}

export interface QueueItem {
  id: string;
  position: number;
  suiteName: string;
  environmentName: string;
  runner: RunnerEngine;
  browserLabel: string;
  trigger: TriggerKind;
  requestedBy: string;
  queuedAt: ISODateString;
  estimatedStartInSeconds: number;
  priority: TestPriority;
  state: Extract<ExecutionState, "queued" | "starting" | "waiting">;
}

export interface RunComparison {
  baseline: TestRun;
  candidate: TestRun;
  metrics: { label: string; baseline: string; candidate: string; delta: string; regressed: boolean }[];
  statusChanges: { caseKey: string; title: string; from: ResultStatus; to: ResultStatus }[];
  screenshotPairs: { caseKey: string; baselineUrl: string; candidateUrl: string; diffPercent: number }[];
  logDiff: { line: string; change: "added" | "removed" | "unchanged" }[];
}

/* ------------------------------------------------------------------ */
/* Schedules / environments / labs / artifacts                         */
/* ------------------------------------------------------------------ */

export interface Schedule {
  id: string;
  name: string;
  suiteId: string;
  suiteName: string;
  cadence: ScheduleCadence;
  cronExpression: string;
  humanCadence: string;
  timezone: string;
  triggers: TriggerKind[];
  environmentId: string;
  environmentName: string;
  browserIds: string[];
  enabled: boolean;
  lastRunAt?: ISODateString;
  nextRunAt: ISODateString;
  lastResult?: ResultStatus;
  owner: string;
}

export interface EnvironmentVariable {
  id: string;
  key: string;
  value: string;
  secret: boolean;
  scope: "run" | "suite" | "global";
}

export interface TestEnvironment {
  id: string;
  name: string;
  kind: EnvironmentKind;
  baseUrl: string;
  apiUrl: string;
  status: "healthy" | "degraded" | "offline";
  latencyMs: number;
  uptime: number;
  concurrencyLimit: number;
  activeRuns: number;
  variables: EnvironmentVariable[];
  updatedAt: ISODateString;
}

export interface BrowserTarget {
  id: string;
  engine: BrowserEngine;
  label: string;
  version: string;
  channel: "stable" | "beta" | "dev";
  viewportClass: ViewportClass;
  width: number;
  height: number;
  headless: boolean;
  available: boolean;
  activeSessions: number;
  maxSessions: number;
}

export interface DeviceTarget {
  id: string;
  kind: DeviceKind;
  name: string;
  os: string;
  osVersion: string;
  width: number;
  height: number;
  pixelRatio: number;
  status: "available" | "busy" | "offline";
  location: string;
}

export interface Artifact {
  id: string;
  runId: string;
  runNumber: number;
  kind: ArtifactKind;
  name: string;
  sizeBytes: number;
  contentType: string;
  url: string;
  caseKey?: string;
  createdAt: ISODateString;
  retainedUntil: ISODateString;
}

/* ------------------------------------------------------------------ */
/* Dashboard / reports / AI                                            */
/* ------------------------------------------------------------------ */

export interface AutomationMetric {
  id: string;
  label: string;
  value: number;
  unit?: "count" | "percent" | "score" | "ms" | "seconds";
  delta?: number;
  trend?: "up" | "down" | "flat";
  intent?: "default" | "success" | "warning" | "danger";
}

export interface AutomationOverview {
  metrics: AutomationMetric[];
  executionTrend: { date: ISODateString; passed: number; failed: number; skipped: number }[];
  durationTrend: { date: ISODateString; averageSeconds: number; p95Seconds: number }[];
  recentRuns: TestRun[];
  queue: QueueItem[];
  upcomingSchedules: Schedule[];
  environments: TestEnvironment[];
  flakyCases: { caseKey: string; title: string; flakeRate: number; runs: number }[];
}

export interface AutomationReport {
  id: string;
  name: string;
  type: "executive" | "execution" | "trend" | "regression" | "performance";
  description: string;
  scope: string;
  generatedAt: ISODateString;
  generatedBy: string;
  formats: ExportFormat[];
  sizeKb: number;
  scheduled: boolean;
}

export type AiGenerationSource =
  | "repository"
  | "swagger"
  | "openapi"
  | "url"
  | "existing-ui"
  | "user-story"
  | "requirement";

export type AiGenerationKind =
  | "smoke"
  | "regression"
  | "negative"
  | "edge-case"
  | "accessibility"
  | "performance";

export interface AiGenerationRequest {
  source: AiGenerationSource;
  input: string;
  kinds: AiGenerationKind[];
  targetSuiteId?: string;
  runner: RunnerEngine;
  maxCases: number;
}

export interface GeneratedTestCase {
  id: string;
  title: string;
  kind: AiGenerationKind;
  priority: TestPriority;
  confidence: number;
  rationale: string;
  steps: { action: StepAction; description: string; expectedResult?: string }[];
  tags: string[];
}

export interface AiGenerationResult {
  id: string;
  request: AiGenerationRequest;
  generatedAt: ISODateString;
  model: string;
  cases: GeneratedTestCase[];
  coverageDelta: number;
}

export type AiSuggestionKind =
  | "missing-test"
  | "duplicate-test"
  | "flaky-test"
  | "slow-test"
  | "unused-test"
  | "optimization";

export interface AiSuggestion {
  id: string;
  kind: AiSuggestionKind;
  title: string;
  detail: string;
  impact: "high" | "medium" | "low";
  confidence: number;
  affected: string[];
  estimatedSavingSeconds?: number;
  recommendation: string;
}

/* ------------------------------------------------------------------ */
/* Inputs                                                              */
/* ------------------------------------------------------------------ */

export interface TestSuiteInput {
  name: string;
  description: string;
  projectId: string;
  priority: TestPriority;
  status: TestStatus;
  owner: string;
  runner: RunnerEngine;
  tags: string[];
}

export type TestCaseInput = Omit<
  TestCase,
  "id" | "key" | "createdAt" | "updatedAt" | "lastResult" | "flaky"
>;

export interface RunRequest {
  suiteIds: string[];
  environmentId: string;
  browserIds: string[];
  deviceIds?: string[];
  runner: RunnerEngine;
  trigger: TriggerKind;
  parallelism: number;
  retryFailed: boolean;
}
