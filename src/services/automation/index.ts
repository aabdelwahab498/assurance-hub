/**
 * Automation Center services.
 *
 * Each service is declared as a TypeScript interface first; the exported const
 * is a local adapter that resolves the interface against the reference dataset
 * through `request()`. Swap `request()` for fetch in Volume 6 — UI never changes.
 */
import { paginate, request } from "../http";
import type { Paginated, QueryParams } from "../types";
import * as db from "./dataset";
import type {
  AiGenerationRequest,
  AiGenerationResult,
  AiSuggestion,
  Artifact,
  AutomationOverview,
  AutomationReport,
  BrowserTarget,
  DeviceTarget,
  ExecutionDetail,
  ExportFormat,
  GeneratedTestCase,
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
} from "./types";

/* ------------------------------------------------------------------ */
/* Generic query helpers                                               */
/* ------------------------------------------------------------------ */

function textOf(value: unknown): string {
  if (Array.isArray(value)) return value.join(" ");
  if (value && typeof value === "object") return "";
  return String(value ?? "");
}

function applyQuery<T extends object>(
  items: T[],
  params: QueryParams,
  searchKeys: (keyof T)[],
  filterKeys: (keyof T)[] = [],
) {
  let out = [...items];
  const q = params.search?.trim().toLowerCase();
  if (q) {
    out = out.filter((item) =>
      searchKeys
        .map((k) => textOf(item[k]))
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }
  for (const key of filterKeys) {
    const raw = params.filters?.[key as string];
    if (!raw || raw === "all") continue;
    const allowed = Array.isArray(raw) ? raw : [raw];
    out = out.filter((item) => allowed.includes(textOf(item[key])));
  }
  if (params.sortBy) {
    const dir = params.sortDir === "desc" ? -1 : 1;
    const key = params.sortBy as keyof T;
    out.sort((a, b) => {
      const av = a[key];
      const bv = b[key];
      if (typeof av === "number" && typeof bv === "number") return (av - bv) * dir;
      return textOf(av).localeCompare(textOf(bv)) * dir;
    });
  }
  return out;
}

function toCsv(rows: Record<string, string | number | boolean>[]) {
  if (!rows.length) return new Blob([""], { type: "text/csv" });
  const header = Object.keys(rows[0]);
  const body = rows
    .map((r) => header.map((h) => `"${textOf(r[h]).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  return new Blob([`${header.join(",")}\n${body}`], { type: "text/csv" });
}

/* ------------------------------------------------------------------ */
/* automationDashboardService                                          */
/* ------------------------------------------------------------------ */

export interface AutomationDashboardService {
  getOverview(range?: "7d" | "30d" | "90d"): Promise<AutomationOverview>;
}

export const automationDashboardService: AutomationDashboardService = {
  getOverview: (range = "30d") =>
    request(`/automation/overview?range=${range}`, () => {
      const points = range === "7d" ? 7 : range === "90d" ? 30 : 30;
      const running = db.runs.filter((r) => r.state === "running" || r.state === "retrying").length;
      const totals = db.runs.reduce(
        (acc, r) => {
          acc.passed += r.totals.passed;
          acc.failed += r.totals.failed;
          acc.blocked += r.totals.blocked;
          acc.skipped += r.totals.skipped;
          acc.flaky += r.totals.flaky;
          acc.duration += r.durationMs;
          return acc;
        },
        { passed: 0, failed: 0, blocked: 0, skipped: 0, flaky: 0, duration: 0 },
      );
      const executed = totals.passed + totals.failed + totals.blocked;
      return {
        metrics: [
          { id: "running", label: "Running executions", value: running, unit: "count", delta: 2, trend: "up", intent: "default" },
          { id: "scheduled", label: "Scheduled runs", value: db.schedules.filter((s) => s.enabled).length, unit: "count", delta: 1, trend: "up", intent: "default" },
          { id: "passed", label: "Passed tests", value: totals.passed, unit: "count", delta: 4.2, trend: "up", intent: "success" },
          { id: "failed", label: "Failed tests", value: totals.failed, unit: "count", delta: 3.1, trend: "down", intent: "danger" },
          { id: "blocked", label: "Blocked tests", value: totals.blocked, unit: "count", delta: 0.4, trend: "flat", intent: "warning" },
          { id: "skipped", label: "Skipped tests", value: totals.skipped, unit: "count", delta: 1.2, trend: "down", intent: "default" },
          { id: "success-rate", label: "Success rate", value: executed ? (totals.passed / executed) * 100 : 0, unit: "percent", delta: 1.8, trend: "up", intent: "success" },
          { id: "avg-duration", label: "Avg execution time", value: Math.round(totals.duration / db.runs.length / 1000), unit: "seconds", delta: 6.4, trend: "down", intent: "success" },
          { id: "flaky", label: "Flaky tests", value: totals.flaky, unit: "count", delta: 2.6, trend: "up", intent: "warning" },
          { id: "queue", label: "Execution queue", value: db.queue.length, unit: "count", delta: 1, trend: "up", intent: "default" },
        ],
        executionTrend: db.executionTrend.slice(-points),
        durationTrend: db.durationTrend.slice(-points),
        recentRuns: db.runs.slice(0, 8),
        queue: db.queue,
        upcomingSchedules: [...db.schedules]
          .filter((s) => s.enabled)
          .sort((a, b) => a.nextRunAt.localeCompare(b.nextRunAt))
          .slice(0, 5),
        environments: db.environments,
        flakyCases: db.flakyCases,
      };
    }),
};

/* ------------------------------------------------------------------ */
/* testSuiteService                                                    */
/* ------------------------------------------------------------------ */

export interface TestSuiteService {
  list(params?: QueryParams): Promise<Paginated<TestSuite>>;
  getById(id: string): Promise<TestSuite>;
  create(input: TestSuiteInput): Promise<TestSuite>;
  update(id: string, input: Partial<TestSuiteInput>): Promise<TestSuite>;
  duplicate(id: string): Promise<TestSuite>;
  archive(ids: string[]): Promise<void>;
  remove(ids: string[]): Promise<void>;
  export(params?: QueryParams): Promise<Blob>;
}

export const testSuiteService: TestSuiteService = {
  list: (params = {}) =>
    request("/automation/suites", () =>
      paginate(
        applyQuery(db.suites, params, ["name", "key", "description", "owner", "tags"], [
          "status",
          "priority",
          "runner",
        ]),
        params.page ?? 1,
        params.pageSize ?? 8,
      ),
    ),
  getById: (id) =>
    request(`/automation/suites/${id}`, () => {
      const found = db.suites.find((s) => s.id === id);
      if (!found) throw new Error("Suite not found");
      return found;
    }),
  create: (input) =>
    request("/automation/suites", () => ({
      ...db.suites[0],
      ...input,
      id: `suite-${db.suites.length + 1}`,
      key: `${input.name.slice(0, 3).toUpperCase()}-S${db.suites.length + 1}`,
      caseCount: 0,
      executionCount: 0,
      successRate: 0,
    })),
  update: (id, input) =>
    request(`/automation/suites/${id}`, () => {
      const found = db.suites.find((s) => s.id === id);
      if (!found) throw new Error("Suite not found");
      return { ...found, ...input };
    }),
  duplicate: (id) =>
    request(`/automation/suites/${id}/duplicate`, () => {
      const found = db.suites.find((s) => s.id === id);
      if (!found) throw new Error("Suite not found");
      return { ...found, id: `${found.id}-copy`, name: `${found.name} (copy)`, executionCount: 0 };
    }),
  archive: (ids) => request("/automation/suites/archive", () => void ids),
  remove: (ids) => request("/automation/suites/delete", () => void ids),
  export: (params = {}) =>
    request("/automation/suites/export", () =>
      toCsv(
        applyQuery(db.suites, params, ["name", "key", "owner"], ["status", "priority", "runner"]).map(
          (s) => ({
            key: s.key,
            name: s.name,
            status: s.status,
            priority: s.priority,
            owner: s.owner,
            runner: s.runner,
            cases: s.caseCount,
            executions: s.executionCount,
            successRate: s.successRate,
            avgDurationSeconds: s.averageDurationSeconds,
          }),
        ),
      ),
    ),
};

/* ------------------------------------------------------------------ */
/* testCaseService                                                     */
/* ------------------------------------------------------------------ */

export interface TestCaseService {
  list(params?: QueryParams): Promise<Paginated<TestCase>>;
  getById(id: string): Promise<TestCase>;
  create(input: TestCaseInput): Promise<TestCase>;
  update(id: string, input: Partial<TestCaseInput>): Promise<TestCase>;
  duplicate(id: string): Promise<TestCase>;
  remove(ids: string[]): Promise<void>;
  listPlans(): Promise<TestPlan[]>;
  export(params?: QueryParams): Promise<Blob>;
}

export const testCaseService: TestCaseService = {
  list: (params = {}) =>
    request("/automation/cases", () =>
      paginate(
        applyQuery(db.testCases, params, ["title", "key", "module", "feature", "owner", "tags"], [
          "priority",
          "status",
          "automationStatus",
          "suiteId",
          "lastResult",
        ]),
        params.page ?? 1,
        params.pageSize ?? 10,
      ),
    ),
  getById: (id) =>
    request(`/automation/cases/${id}`, () => {
      const found = db.testCases.find((c) => c.id === id);
      if (!found) throw new Error("Test case not found");
      return found;
    }),
  create: (input) =>
    request("/automation/cases", () => ({
      ...db.testCases[0],
      ...input,
      id: `case-${db.testCases.length + 1}`,
      key: `NEW-C${db.testCases.length + 1}`,
    })),
  update: (id, input) =>
    request(`/automation/cases/${id}`, () => {
      const found = db.testCases.find((c) => c.id === id);
      if (!found) throw new Error("Test case not found");
      return { ...found, ...input, updatedAt: new Date().toISOString() };
    }),
  duplicate: (id) =>
    request(`/automation/cases/${id}/duplicate`, () => {
      const found = db.testCases.find((c) => c.id === id);
      if (!found) throw new Error("Test case not found");
      return { ...found, id: `${found.id}-copy`, title: `${found.title} (copy)` };
    }),
  remove: (ids) => request("/automation/cases/delete", () => void ids),
  listPlans: () => request("/automation/plans", () => db.plans),
  export: (params = {}) =>
    request("/automation/cases/export", () =>
      toCsv(
        applyQuery(db.testCases, params, ["title", "key"], ["priority", "status"]).map((c) => ({
          key: c.key,
          title: c.title,
          suite: c.suiteId,
          priority: c.priority,
          automation: c.automationStatus,
          steps: c.steps.length,
          lastResult: c.lastResult,
          owner: c.owner,
        })),
      ),
    ),
};

/* ------------------------------------------------------------------ */
/* executionService                                                    */
/* ------------------------------------------------------------------ */

export interface ExecutionService {
  listRuns(params?: QueryParams): Promise<Paginated<TestRun>>;
  getRun(id: string): Promise<ExecutionDetail>;
  start(input: RunRequest): Promise<TestRun>;
  cancel(id: string): Promise<void>;
  restart(id: string): Promise<TestRun>;
  retryFailed(id: string): Promise<TestRun>;
  listQueue(): Promise<QueueItem[]>;
  dequeue(id: string): Promise<void>;
  reprioritise(id: string, position: number): Promise<QueueItem[]>;
  compare(baselineId: string, candidateId: string): Promise<RunComparison>;
  /** Realtime-ready: the API will back this with SSE/SignalR in Volume 6. */
  subscribe(runId: string, onEvent: (detail: ExecutionDetail) => void): () => void;
  export(params?: QueryParams): Promise<Blob>;
}

function detailFor(id: string): ExecutionDetail {
  const run = db.runs.find((r) => r.id === id);
  if (!run) throw new Error("Run not found");
  return {
    run,
    logs: db.buildLogs(run.id),
    timeline: db.buildTimeline(run.id),
    steps: db.buildStepResults(run.id, 14),
    artifacts: db.artifacts.filter((a) => a.runId === run.id).slice(0, 8),
  };
}

export const executionService: ExecutionService = {
  listRuns: (params = {}) =>
    request("/automation/runs", () =>
      paginate(
        applyQuery(db.runs, params, ["suiteName", "triggeredBy", "branch", "commitSha"], [
          "state",
          "trigger",
          "environmentId",
          "runner",
        ]),
        params.page ?? 1,
        params.pageSize ?? 10,
      ),
    ),
  getRun: (id) => request(`/automation/runs/${id}`, () => detailFor(id)),
  start: (input) =>
    request("/automation/runs", () => ({
      ...db.runs[0],
      id: `run-${Date.now()}`,
      state: "queued" as const,
      trigger: input.trigger,
      environmentId: input.environmentId,
    })),
  cancel: (id) => request(`/automation/runs/${id}/cancel`, () => void id),
  restart: (id) => request(`/automation/runs/${id}/restart`, () => detailFor(id).run),
  retryFailed: (id) => request(`/automation/runs/${id}/retry-failed`, () => detailFor(id).run),
  listQueue: () => request("/automation/queue", () => db.queue),
  dequeue: (id) => request(`/automation/queue/${id}`, () => void id),
  reprioritise: (id, position) =>
    request(`/automation/queue/${id}/position`, () => {
      const items = [...db.queue];
      const from = items.findIndex((q) => q.id === id);
      if (from < 0) return items;
      const [moved] = items.splice(from, 1);
      items.splice(Math.max(0, Math.min(items.length, position)), 0, moved);
      return items.map((q, i) => ({ ...q, position: i + 1 }));
    }),
  compare: (baselineId, candidateId) =>
    request(`/automation/runs/compare`, () => {
      const baseline = detailFor(baselineId).run;
      const candidate = detailFor(candidateId).run;
      const pct = (r: TestRun) =>
        r.totals.total ? (r.totals.passed / r.totals.total) * 100 : 0;
      return {
        baseline,
        candidate,
        metrics: [
          { label: "Pass rate", baseline: `${pct(baseline).toFixed(1)}%`, candidate: `${pct(candidate).toFixed(1)}%`, delta: `${(pct(candidate) - pct(baseline)).toFixed(1)} pts`, regressed: pct(candidate) < pct(baseline) },
          { label: "Duration", baseline: `${Math.round(baseline.durationMs / 1000)}s`, candidate: `${Math.round(candidate.durationMs / 1000)}s`, delta: `${Math.round((candidate.durationMs - baseline.durationMs) / 1000)}s`, regressed: candidate.durationMs > baseline.durationMs },
          { label: "Failed", baseline: String(baseline.totals.failed), candidate: String(candidate.totals.failed), delta: String(candidate.totals.failed - baseline.totals.failed), regressed: candidate.totals.failed > baseline.totals.failed },
          { label: "Flaky", baseline: String(baseline.totals.flaky), candidate: String(candidate.totals.flaky), delta: String(candidate.totals.flaky - baseline.totals.flaky), regressed: candidate.totals.flaky > baseline.totals.flaky },
          { label: "Peak memory", baseline: `${baseline.resources.memoryMb} MB`, candidate: `${candidate.resources.memoryMb} MB`, delta: `${candidate.resources.memoryMb - baseline.resources.memoryMb} MB`, regressed: candidate.resources.memoryMb > baseline.resources.memoryMb },
        ],
        statusChanges: db.testCases.slice(0, 6).map((c, i) => ({
          caseKey: c.key,
          title: c.title,
          from: (["passed", "passed", "failed", "flaky", "passed", "skipped"] as const)[i],
          to: (["failed", "passed", "passed", "passed", "flaky", "passed"] as const)[i],
        })),
        screenshotPairs: db.testCases.slice(0, 3).map((c, i) => ({
          caseKey: c.key,
          baselineUrl: `/artifacts/${baseline.id}/step-${i + 1}.png`,
          candidateUrl: `/artifacts/${candidate.id}/step-${i + 1}.png`,
          diffPercent: [0, 2.4, 11.8][i],
        })),
        logDiff: [
          { line: "Session created on grid node eu-west-1c", change: "unchanged" },
          { line: "POST /v1/payments → 201 Created (214ms)", change: "removed" },
          { line: "POST /v1/payments → 500 Internal Server Error (1,842ms)", change: "added" },
          { line: "Retrying step 8 after transient timeout (attempt 2/3)", change: "added" },
          { line: "Assertion passed: text contains \"Payment successful\"", change: "removed" },
          { line: "Trace written → artifacts/trace.zip", change: "unchanged" },
        ],
      };
    }),
  subscribe: (runId, onEvent) => {
    let active = true;
    const tick = () => {
      if (!active) return;
      onEvent(detailFor(runId));
    };
    const handle = setInterval(tick, 4000);
    return () => {
      active = false;
      clearInterval(handle);
    };
  },
  export: (params = {}) =>
    request("/automation/runs/export", () =>
      toCsv(
        applyQuery(db.runs, params, ["suiteName"], ["state"]).map((r) => ({
          run: `#${r.number}`,
          suite: r.suiteName,
          state: r.state,
          environment: r.environmentName,
          passed: r.totals.passed,
          failed: r.totals.failed,
          durationSeconds: Math.round(r.durationMs / 1000),
          startedAt: r.startedAt,
        })),
      ),
    ),
};

/* ------------------------------------------------------------------ */
/* scheduleService                                                     */
/* ------------------------------------------------------------------ */

export interface ScheduleService {
  list(params?: QueryParams): Promise<Paginated<Schedule>>;
  create(input: Omit<Schedule, "id" | "lastRunAt" | "lastResult">): Promise<Schedule>;
  update(id: string, input: Partial<Schedule>): Promise<Schedule>;
  setEnabled(id: string, enabled: boolean): Promise<Schedule>;
  runNow(id: string): Promise<TestRun>;
  remove(id: string): Promise<void>;
}

export const scheduleService: ScheduleService = {
  list: (params = {}) =>
    request("/automation/schedules", () =>
      paginate(
        applyQuery(db.schedules, params, ["name", "suiteName", "owner", "cronExpression"], [
          "cadence",
          "environmentId",
        ]),
        params.page ?? 1,
        params.pageSize ?? 10,
      ),
    ),
  create: (input) =>
    request("/automation/schedules", () => ({ ...input, id: `sch-${Date.now()}` })),
  update: (id, input) =>
    request(`/automation/schedules/${id}`, () => {
      const found = db.schedules.find((s) => s.id === id);
      if (!found) throw new Error("Schedule not found");
      return { ...found, ...input };
    }),
  setEnabled: (id, enabled) =>
    request(`/automation/schedules/${id}/enabled`, () => {
      const found = db.schedules.find((s) => s.id === id);
      if (!found) throw new Error("Schedule not found");
      return { ...found, enabled };
    }),
  runNow: (id) => request(`/automation/schedules/${id}/run`, () => ({ ...db.runs[0], planId: id })),
  remove: (id) => request(`/automation/schedules/${id}`, () => void id),
};

/* ------------------------------------------------------------------ */
/* environmentService / browserService / deviceService                 */
/* ------------------------------------------------------------------ */

export interface EnvironmentService {
  list(): Promise<TestEnvironment[]>;
  getById(id: string): Promise<TestEnvironment>;
  update(id: string, input: Partial<TestEnvironment>): Promise<TestEnvironment>;
  upsertVariable(
    envId: string,
    variable: TestEnvironment["variables"][number],
  ): Promise<TestEnvironment>;
  removeVariable(envId: string, variableId: string): Promise<TestEnvironment>;
}

export const environmentService: EnvironmentService = {
  list: () => request("/automation/environments", () => db.environments),
  getById: (id) =>
    request(`/automation/environments/${id}`, () => {
      const found = db.environments.find((e) => e.id === id);
      if (!found) throw new Error("Environment not found");
      return found;
    }),
  update: (id, input) =>
    request(`/automation/environments/${id}`, () => {
      const found = db.environments.find((e) => e.id === id);
      if (!found) throw new Error("Environment not found");
      return { ...found, ...input };
    }),
  upsertVariable: (envId, variable) =>
    request(`/automation/environments/${envId}/variables`, () => {
      const found = db.environments.find((e) => e.id === envId);
      if (!found) throw new Error("Environment not found");
      const variables = found.variables.some((v) => v.id === variable.id)
        ? found.variables.map((v) => (v.id === variable.id ? variable : v))
        : [...found.variables, variable];
      return { ...found, variables };
    }),
  removeVariable: (envId, variableId) =>
    request(`/automation/environments/${envId}/variables/${variableId}`, () => {
      const found = db.environments.find((e) => e.id === envId);
      if (!found) throw new Error("Environment not found");
      return { ...found, variables: found.variables.filter((v) => v.id !== variableId) };
    }),
};

export interface BrowserService {
  list(): Promise<BrowserTarget[]>;
  createCustom(input: Pick<BrowserTarget, "engine" | "width" | "height" | "label">): Promise<BrowserTarget>;
}

export const browserService: BrowserService = {
  list: () => request("/automation/browsers", () => db.browsers),
  createCustom: (input) =>
    request("/automation/browsers", () => ({
      ...db.browsers[0],
      ...input,
      id: `br-custom-${Date.now()}`,
      viewportClass: "custom" as const,
    })),
};

export interface DeviceService {
  list(): Promise<DeviceTarget[]>;
  createCustom(input: Pick<DeviceTarget, "name" | "os" | "osVersion" | "width" | "height">): Promise<DeviceTarget>;
}

export const deviceService: DeviceService = {
  list: () => request("/automation/devices", () => db.devices),
  createCustom: (input) =>
    request("/automation/devices", () => ({
      ...db.devices[0],
      ...input,
      id: `dev-custom-${Date.now()}`,
      kind: "custom" as const,
    })),
};

/* ------------------------------------------------------------------ */
/* artifactService / reportService                                     */
/* ------------------------------------------------------------------ */

export interface ArtifactService {
  list(params?: QueryParams): Promise<Paginated<Artifact>>;
  download(id: string): Promise<Blob>;
  remove(ids: string[]): Promise<void>;
}

export const artifactService: ArtifactService = {
  list: (params = {}) =>
    request("/automation/artifacts", () =>
      paginate(
        applyQuery(db.artifacts, params, ["name", "caseKey"], ["kind", "runId"]),
        params.page ?? 1,
        params.pageSize ?? 12,
      ),
    ),
  download: (id) =>
    request(`/automation/artifacts/${id}`, () =>
      new Blob([`artifact:${id}`], { type: "application/octet-stream" }),
    ),
  remove: (ids) => request("/automation/artifacts/delete", () => void ids),
};

export interface ReportService {
  list(): Promise<AutomationReport[]>;
  generate(type: AutomationReport["type"], scope: string): Promise<AutomationReport>;
  export(id: string, format: ExportFormat): Promise<Blob>;
}

export const reportService: ReportService = {
  list: () => request("/automation/reports", () => db.reports),
  generate: (type, scope) =>
    request("/automation/reports", () => ({
      ...db.reports[0],
      id: `rep-${Date.now()}`,
      type,
      scope,
      generatedAt: new Date().toISOString(),
    })),
  export: (id, format) =>
    request(`/automation/reports/${id}/export?format=${format}`, () =>
      new Blob([`report:${id}:${format}`], { type: "application/octet-stream" }),
    ),
};

/* ------------------------------------------------------------------ */
/* aiTestGeneratorService                                              */
/* ------------------------------------------------------------------ */

export interface AiTestGeneratorService {
  generate(input: AiGenerationRequest): Promise<AiGenerationResult>;
  listSuggestions(): Promise<AiSuggestion[]>;
  acceptSuggestion(id: string): Promise<void>;
  dismissSuggestion(id: string): Promise<void>;
  importCases(resultId: string, caseIds: string[], suiteId: string): Promise<{ imported: number }>;
}

const kindTitles: Record<string, string[]> = {
  smoke: ["Sign in with valid credentials", "Load the dashboard shell", "Create a draft order"],
  regression: ["Promo code recalculates the order total", "Saved cards survive a session refresh", "Pagination preserves active filters"],
  negative: ["Expired card is declined with a clear message", "Malformed payload returns 400", "Unauthorized tenant cannot read orders"],
  "edge-case": ["Order total at the currency precision boundary", "Concurrent checkout in two tabs", "Unicode names in the billing address"],
  accessibility: ["Keyboard-only checkout completion", "Error summary is announced by the screen reader", "Contrast meets WCAG 2.2 AA"],
  performance: ["Checkout p95 stays under 800ms at 200 VUs", "Search sustains 500 rps", "Cold-start latency below 1.2s"],
};

export const aiTestGeneratorService: AiTestGeneratorService = {
  generate: (input) =>
    request(
      "/automation/ai/generate",
      () => {
        const cases: GeneratedTestCase[] = input.kinds.flatMap((kind, k) =>
          (kindTitles[kind] ?? []).slice(0, Math.max(1, Math.ceil(input.maxCases / input.kinds.length))).map((title, i) => ({
            id: `gen-${kind}-${i}`,
            title,
            kind,
            priority: (["critical", "high", "medium", "low"] as const)[(k + i) % 4],
            confidence: 0.72 + ((k + i) % 5) * 0.05,
            rationale: `Derived from the ${input.source.replace("-", " ")} input; no equivalent case exists in the selected suite.`,
            tags: [kind, input.runner],
            steps: [
              { action: "open-url", description: "Open the target entry point", expectedResult: "The page loads without console errors" },
              { action: "type", description: "Provide the required input data" },
              { action: "click", description: "Submit the workflow" },
              { action: "assert-text", description: "Verify the success criteria", expectedResult: "The expected confirmation is displayed" },
            ],
          })),
        );
        return {
          id: `aigen-${Date.now()}`,
          request: input,
          generatedAt: new Date().toISOString(),
          model: "assurance-test-synth-2",
          cases: cases.slice(0, input.maxCases),
          coverageDelta: Math.min(18, cases.length * 1.4),
        };
      },
      { latency: 1400 },
    ),
  listSuggestions: () => request("/automation/ai/suggestions", () => db.suggestions),
  acceptSuggestion: (id) => request(`/automation/ai/suggestions/${id}/accept`, () => void id),
  dismissSuggestion: (id) => request(`/automation/ai/suggestions/${id}/dismiss`, () => void id),
  importCases: (resultId, caseIds, suiteId) =>
    request("/automation/ai/import", () => ({ imported: caseIds.length, resultId, suiteId }).imported ? { imported: caseIds.length } : { imported: 0 }),
};
