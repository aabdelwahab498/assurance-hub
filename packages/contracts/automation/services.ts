/** Automation module — service interfaces. Documentation only; no implementations. */
import type { ID, Paginated, QueryParams } from "../common";
import type {
  AiGenerationKind,
  AiGenerationRequest,
  AiGenerationResult,
  AiSuggestion,
  Artifact,
  AutomationOverview,
  AutomationReport,
  AutomationSettings,
  BrowserTarget,
  DeviceTarget,
  ExecutionDetail,
  QueueItem,
  RunComparison,
  RunRequest,
  Schedule,
  TestCase,
  TestCaseInput,
  TestEnvironment,
  TestPlan,
  TestRun,
  TestSuite,
  TestSuiteInput,
} from "./models";

export interface AutomationDashboardService {
  /** Requires `Permission.AutomationRead`. `GET /api/v1/automation/overview` */
  getOverview(): Promise<AutomationOverview>;
}

export interface TestSuiteService {
  /** Requires `Permission.AutomationRead`. `GET /api/v1/automation/suites` */
  list(params?: QueryParams): Promise<Paginated<TestSuite>>;
  /** Requires `Permission.AutomationRead`. `GET /api/v1/automation/suites/{id}` */
  get(id: ID): Promise<TestSuite>;
  /** Requires `Permission.AutomationWrite`. `POST /api/v1/automation/suites` */
  create(input: TestSuiteInput): Promise<TestSuite>;
  /** Requires `Permission.AutomationWrite`. `PATCH /api/v1/automation/suites/{id}` */
  update(id: ID, patch: Partial<TestSuiteInput>): Promise<TestSuite>;
  /** Requires `Permission.AutomationWrite`. `DELETE /api/v1/automation/suites/{id}` */
  remove(id: ID): Promise<void>;
}

export interface TestCaseService {
  /** Requires `Permission.AutomationRead`. `GET /api/v1/automation/cases` */
  list(suiteId?: ID, params?: QueryParams): Promise<Paginated<TestCase>>;
  /** Requires `Permission.AutomationRead`. `GET /api/v1/automation/cases/{id}` */
  get(id: ID): Promise<TestCase>;
  /** Requires `Permission.AutomationWrite`. `POST /api/v1/automation/cases` */
  create(input: TestCaseInput): Promise<TestCase>;
  /** Requires `Permission.AutomationWrite`. `PATCH /api/v1/automation/cases/{id}` */
  update(id: ID, patch: Partial<TestCaseInput>): Promise<TestCase>;
  /** Requires `Permission.AutomationWrite`. `DELETE /api/v1/automation/cases/{id}` */
  remove(id: ID): Promise<void>;
  /** Requires `Permission.AutomationWrite`. `POST /api/v1/automation/cases/{id}/duplicate` */
  duplicate(id: ID): Promise<TestCase>;
}

export interface TestPlanService {
  /** Requires `Permission.AutomationRead`. `GET /api/v1/automation/plans` */
  list(params?: QueryParams): Promise<Paginated<TestPlan>>;
  /** Requires `Permission.AutomationRead`. `GET /api/v1/automation/plans/{id}` */
  get(id: ID): Promise<TestPlan>;
  /** Requires `Permission.AutomationWrite`. `POST /api/v1/automation/plans` */
  create(input: Omit<TestPlan, "id" | "coverage">): Promise<TestPlan>;
  /** Requires `Permission.AutomationWrite`. `PATCH /api/v1/automation/plans/{id}` */
  update(id: ID, patch: Partial<TestPlan>): Promise<TestPlan>;
  /** Requires `Permission.AutomationWrite`. `DELETE /api/v1/automation/plans/{id}` */
  remove(id: ID): Promise<void>;
}

export interface TestExecutionService {
  /** Requires `Permission.AutomationRead`. `GET /api/v1/automation/runs` */
  list(params?: QueryParams): Promise<Paginated<TestRun>>;
  /** Requires `Permission.AutomationRead`. `GET /api/v1/automation/runs/{id}` */
  get(id: ID): Promise<TestRun>;
  /** Requires `Permission.AutomationRead`. `GET /api/v1/automation/runs/{id}/detail` */
  getDetail(id: ID): Promise<ExecutionDetail>;
  /** Requires `Permission.AutomationExecute`. `POST /api/v1/automation/runs` */
  start(request: RunRequest): Promise<TestRun>;
  /** Requires `Permission.AutomationExecute`. `POST /api/v1/automation/runs/{id}/cancel` */
  cancel(id: ID, reason?: string): Promise<TestRun>;
  /** Requires `Permission.AutomationExecute`. `POST /api/v1/automation/runs/{id}/retry` */
  retry(id: ID, onlyFailed: boolean): Promise<TestRun>;
  /** Requires `Permission.AutomationRead`. `GET /api/v1/automation/runs/compare` */
  compare(baselineRunId: ID, candidateRunId: ID): Promise<RunComparison>;
}

export interface ExecutionQueueService {
  /** Requires `Permission.AutomationRead`. `GET /api/v1/automation/queue` */
  list(): Promise<QueueItem[]>;
  /** Requires `Permission.AutomationExecute`. `PATCH /api/v1/automation/queue/{itemId}/reorder` */
  reorder(itemId: ID, position: number): Promise<QueueItem[]>;
  /** Requires `Permission.AutomationExecute`. `DELETE /api/v1/automation/queue/{itemId}` */
  remove(itemId: ID): Promise<void>;
}

export interface ScheduleService {
  /** Requires `Permission.AutomationRead`. `GET /api/v1/automation/schedules` */
  list(params?: QueryParams): Promise<Paginated<Schedule>>;
  /** Requires `Permission.AutomationRead`. `GET /api/v1/automation/schedules/{id}` */
  get(id: ID): Promise<Schedule>;
  /** Requires `Permission.AutomationWrite`. `POST /api/v1/automation/schedules` */
  create(input: Omit<Schedule, "id" | "suiteName" | "environmentName" | "lastRunAt" | "nextRunAt" | "lastResult">): Promise<Schedule>;
  /** Requires `Permission.AutomationWrite`. `PATCH /api/v1/automation/schedules/{id}` */
  update(id: ID, patch: Partial<Schedule>): Promise<Schedule>;
  /** Requires `Permission.AutomationWrite`. `DELETE /api/v1/automation/schedules/{id}` */
  remove(id: ID): Promise<void>;
  /** Requires `Permission.AutomationWrite`. `PATCH /api/v1/automation/schedules/{id}/toggle` */
  toggle(id: ID, enabled: boolean): Promise<Schedule>;
}

export interface EnvironmentService {
  /** Requires `Permission.AutomationRead`. `GET /api/v1/automation/environments` */
  list(params?: QueryParams): Promise<Paginated<TestEnvironment>>;
  /** Requires `Permission.AutomationRead`. `GET /api/v1/automation/environments/{id}` */
  get(id: ID): Promise<TestEnvironment>;
  /** Requires `Permission.AutomationWrite`. `POST /api/v1/automation/environments` */
  create(input: Omit<TestEnvironment, "id" | "status" | "latencyMs" | "uptime" | "activeRuns" | "variables" | "updatedAt">): Promise<TestEnvironment>;
  /** Requires `Permission.AutomationWrite`. `PATCH /api/v1/automation/environments/{id}` */
  update(id: ID, patch: Partial<TestEnvironment>): Promise<TestEnvironment>;
  /** Requires `Permission.AutomationWrite`. `DELETE /api/v1/automation/environments/{id}` */
  remove(id: ID): Promise<void>;
}

export interface BrowserLabService {
  /** Requires `Permission.AutomationRead`. `GET /api/v1/automation/browsers` */
  listBrowsers(): Promise<BrowserTarget[]>;
  /** Requires `Permission.AutomationRead`. `GET /api/v1/automation/devices` */
  listDevices(): Promise<DeviceTarget[]>;
}

export interface ArtifactService {
  /** Requires `Permission.AutomationRead`. `GET /api/v1/automation/artifacts` */
  list(runId?: ID, params?: QueryParams): Promise<Paginated<Artifact>>;
  /** Requires `Permission.AutomationRead`. `GET /api/v1/automation/artifacts/{id}` */
  get(id: ID): Promise<Artifact>;
  /** Requires `Permission.AutomationWrite`. `DELETE /api/v1/automation/artifacts/{id}` */
  remove(id: ID): Promise<void>;
}

export interface AiGenerationService {
  /** Requires `Permission.AutomationRead`. `GET /api/v1/automation/ai/generations` */
  list(params?: QueryParams): Promise<Paginated<AiGenerationResult>>;
  /** Requires `Permission.AutomationRead`. `GET /api/v1/automation/ai/generations/{id}` */
  get(id: ID): Promise<AiGenerationResult>;
  /** Requires `Permission.AutomationWrite`. `POST /api/v1/automation/ai/generate` */
  generate(request: AiGenerationRequest): Promise<AiGenerationResult>;
  /** Requires `Permission.AutomationRead`. `GET /api/v1/automation/ai/kinds` */
  kinds(): Promise<AiGenerationKind[]>;
}

export interface AiSuggestionService {
  /** Requires `Permission.AutomationRead`. `GET /api/v1/automation/ai/suggestions` */
  list(params?: QueryParams): Promise<Paginated<AiSuggestion>>;
  /** Requires `Permission.AutomationWrite`. `POST /api/v1/automation/ai/suggestions/{suggestionId}/apply` */
  apply(suggestionId: ID): Promise<void>;
  /** Requires `Permission.AutomationWrite`. `POST /api/v1/automation/ai/suggestions/{suggestionId}/dismiss` */
  dismiss(suggestionId: ID): Promise<void>;
}

export interface AutomationReportService {
  /** Requires `Permission.AutomationRead`. `GET /api/v1/automation/reports` */
  list(params?: QueryParams): Promise<Paginated<AutomationReport>>;
  /** Requires `Permission.AutomationRead`. `GET /api/v1/automation/reports/{id}` */
  get(id: ID): Promise<AutomationReport>;
  /** Requires `Permission.AutomationWrite`. `POST /api/v1/automation/reports` */
  generate(type: string, scope: string, format: string): Promise<AutomationReport>;
  /** Requires `Permission.AutomationWrite`. `DELETE /api/v1/automation/reports/{id}` */
  remove(id: ID): Promise<void>;
}

export interface AutomationSettingsService {
  /** Requires `Permission.AutomationRead`. `GET /api/v1/automation/settings` */
  get(): Promise<AutomationSettings>;
  /** Requires `Permission.AutomationAdmin`. `PATCH /api/v1/automation/settings` */
  update(patch: Partial<AutomationSettings>): Promise<AutomationSettings>;
}
