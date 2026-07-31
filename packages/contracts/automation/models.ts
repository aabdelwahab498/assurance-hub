/** Automation module — suites, cases, plans, runs, queue, schedules, environments, browsers, devices, artifacts. */
import type { ExportFormat, ID, ISODateString } from "../common";
import type {
  ArtifactKind,
  AutomationStatus,
  BrowserEngine,
  DeviceKind,
  EnvironmentKind,
  ExecutionState,
  LocatorStrategy,
  ResultStatus,
  RunnerEngine,
  ScheduleCadence,
  StepAction,
  TestPriority,
  TestStatus,
  TriggerKind,
  ViewportClass,
} from "./enums";

export interface StepAssertion {
  id: ID;
  type: "equals" | "contains" | "matches" | "greater-than" | "less-than" | "exists" | "not-exists";
  target: string;
  expected: string;
  negate?: boolean;
}

export interface StepCondition {
  id: ID;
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
  id: ID;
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

export interface TestAttachment {
  id: ID;
  name: string;
  sizeBytes: number;
  contentType: string;
  url: string;
}

export interface CustomField {
  id: ID;
  key: string;
  label: string;
  value: string;
  type: "text" | "number" | "select" | "boolean";
}

export interface TestCase {
  id: ID;
  key: string;
  suiteId: ID;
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
  id: ID;
  key: string;
  name: string;
  description: string;
  projectId: ID;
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
  id: ID;
  name: string;
  description: string;
  milestone: string;
  suiteIds: ID[];
  environmentId: ID;
  browserIds: ID[];
  deviceIds: ID[];
  status: "planned" | "in-progress" | "completed" | "on-hold";
  coverage: number;
  ownerName: string;
  startsAt: ISODateString;
  endsAt: ISODateString;
}

export interface ExecutionLogEntry {
  id: ID;
  timestamp: ISODateString;
  level: "debug" | "info" | "warn" | "error";
  source: string;
  message: string;
}

export interface ExecutionTimelineEvent {
  id: ID;
  state: ExecutionState;
  label: string;
  detail?: string;
  at: ISODateString;
  durationMs?: number;
}

export interface ExecutionStepResult {
  stepId: ID;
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
  id: ID;
  number: number;
  suiteId: ID;
  suiteName: string;
  planId?: ID;
  projectId: ID;
  state: ExecutionState;
  trigger: TriggerKind;
  triggeredBy: string;
  runner: RunnerEngine;
  environmentId: ID;
  environmentName: string;
  browserId: ID;
  browserLabel: string;
  deviceId?: ID;
  branch: string;
  commitSha: string;
  totals: { total: number; passed: number; failed: number; blocked: number; skipped: number; flaky: number };
  progressPercent: number;
  currentStep?: string;
  startedAt: ISODateString;
  finishedAt?: ISODateString;
  durationMs: number;
  resources: ExecutionResources;
  artifactCount: number;
}

export interface Artifact {
  id: ID;
  runId: ID;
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

export interface ExecutionDetail {
  run: TestRun;
  logs: ExecutionLogEntry[];
  timeline: ExecutionTimelineEvent[];
  steps: ExecutionStepResult[];
  artifacts: Artifact[];
}

export interface QueueItem {
  id: ID;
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

export interface Schedule {
  id: ID;
  name: string;
  suiteId: ID;
  suiteName: string;
  cadence: ScheduleCadence;
  cronExpression: string;
  humanCadence: string;
  timezone: string;
  triggers: TriggerKind[];
  environmentId: ID;
  environmentName: string;
  browserIds: ID[];
  enabled: boolean;
  lastRunAt?: ISODateString;
  nextRunAt: ISODateString;
  lastResult?: ResultStatus;
  owner: string;
}

export interface EnvironmentVariable {
  id: ID;
  key: string;
  value: string;
  secret: boolean;
  scope: "run" | "suite" | "global";
}

export interface TestEnvironment {
  id: ID;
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
  id: ID;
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
  id: ID;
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

export interface AutomationOverview {
  executionTrend: { date: ISODateString; passed: number; failed: number; skipped: number }[];
  durationTrend: { date: ISODateString; averageSeconds: number; p95Seconds: number }[];
  recentRuns: TestRun[];
  queue: QueueItem[];
  upcomingSchedules: Schedule[];
  environments: TestEnvironment[];
  flakyCases: { caseKey: string; title: string; flakeRate: number; runs: number }[];
}

export type AiGenerationSource =
  | "repository"
  | "swagger"
  | "openapi"
  | "url"
  | "existing-ui"
  | "user-story"
  | "requirement";

export type AiGenerationKind = "smoke" | "regression" | "negative" | "edge-case" | "accessibility" | "performance";

export interface AiGenerationRequest {
  source: AiGenerationSource;
  input: string;
  kinds: AiGenerationKind[];
  targetSuiteId?: ID;
  runner: RunnerEngine;
  maxCases: number;
}

export interface GeneratedTestCase {
  id: ID;
  title: string;
  kind: AiGenerationKind;
  priority: TestPriority;
  confidence: number;
  rationale: string;
  steps: { action: StepAction; description: string; expectedResult?: string }[];
  tags: string[];
}

export interface AiGenerationResult {
  id: ID;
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
  id: ID;
  kind: AiSuggestionKind;
  title: string;
  detail: string;
  impact: "high" | "medium" | "low";
  confidence: number;
  affected: string[];
  estimatedSavingSeconds?: number;
  recommendation: string;
}

export interface AutomationMetric {
  id: ID;
  label: string;
  value: number;
  unit?: "count" | "percent" | "score" | "ms" | "seconds";
  delta?: number;
  trend?: "up" | "down" | "flat";
  intent?: "default" | "success" | "warning" | "danger";
}

export interface AutomationReport {
  id: ID;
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

export interface TestSuiteInput {
  name: string;
  description: string;
  projectId: ID;
  priority: TestPriority;
  status: TestStatus;
  owner: string;
  runner: RunnerEngine;
  tags: string[];
}

export type TestCaseInput = Omit<TestCase, "id" | "key" | "createdAt" | "updatedAt" | "lastResult" | "flaky">;

export interface RunRequest {
  suiteIds: ID[];
  environmentId: ID;
  browserIds: ID[];
  deviceIds?: ID[];
  runner: RunnerEngine;
  trigger: TriggerKind;
  parallelism: number;
  retryFailed: boolean;
}

export interface AutomationSettings {
  aiPolicies: {
    autoGenerateFromRepository: boolean;
    autoSuggest: boolean;
    minConfidenceToSuggest: number;
    model: string;
    defaultKinds: AiGenerationKind[];
  };
  executionPolicies: {
    defaultRunner: RunnerEngine;
    defaultParallelism: number;
    retryFailedByDefault: boolean;
    artifactRetentionDays: number;
    maxQueueWaitSeconds: number;
  };
  notificationPolicies: {
    notifyOnFailure: boolean;
    notifyOnFlaky: boolean;
    channels: string[];
  };
}
