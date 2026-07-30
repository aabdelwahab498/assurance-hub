/**
 * Deterministic reference dataset for the Automation Center.
 * Replaced wholesale by API responses in Volume 6 — nothing here leaks into UI code.
 */
import type {
  AiSuggestion,
  Artifact,
  ArtifactKind,
  AutomationReport,
  BrowserTarget,
  DeviceTarget,
  ExecutionLogEntry,
  ExecutionStepResult,
  ExecutionTimelineEvent,
  QueueItem,
  ResultStatus,
  RunnerEngine,
  Schedule,
  StepAction,
  TestCase,
  TestEnvironment,
  TestPlan,
  TestRun,
  TestStep,
  TestSuite,
} from "./types";

/* Deterministic pseudo-random so charts/tables never jitter between renders. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const NOW = new Date("2026-07-30T18:00:00.000Z").getTime();
const iso = (offsetMinutes: number) => new Date(NOW + offsetMinutes * 60_000).toISOString();
const day = (offsetDays: number) =>
  new Date(NOW + offsetDays * 86_400_000).toISOString().slice(0, 10);

const owners = ["Omar Haddad", "Rita Kovac", "Marta Lindqvist", "Dana Whitfield", "Tomás Reyes"];
const runners: RunnerEngine[] = ["playwright", "selenium", "cypress", "appium", "k6", "postman"];

/* ------------------------------------------------------------------ */
/* Environments, browsers, devices                                     */
/* ------------------------------------------------------------------ */

export const environments: TestEnvironment[] = [
  {
    id: "env-dev",
    name: "Development",
    kind: "development",
    baseUrl: "https://dev.northwind.io",
    apiUrl: "https://api.dev.northwind.io",
    status: "healthy",
    latencyMs: 84,
    uptime: 99.62,
    concurrencyLimit: 8,
    activeRuns: 1,
    updatedAt: iso(-320),
    variables: [
      { id: "v1", key: "BASE_URL", value: "https://dev.northwind.io", secret: false, scope: "global" },
      { id: "v2", key: "API_TOKEN", value: "••••••••••••", secret: true, scope: "global" },
      { id: "v3", key: "SEED_DATA", value: "true", scope: "run", secret: false },
    ],
  },
  {
    id: "env-test",
    name: "Testing",
    kind: "testing",
    baseUrl: "https://test.northwind.io",
    apiUrl: "https://api.test.northwind.io",
    status: "healthy",
    latencyMs: 96,
    uptime: 99.91,
    concurrencyLimit: 16,
    activeRuns: 3,
    updatedAt: iso(-190),
    variables: [
      { id: "v4", key: "BASE_URL", value: "https://test.northwind.io", secret: false, scope: "global" },
      { id: "v5", key: "PAYMENTS_KEY", value: "••••••••••••", secret: true, scope: "suite" },
      { id: "v6", key: "PARALLELISM", value: "8", secret: false, scope: "run" },
    ],
  },
  {
    id: "env-staging",
    name: "Staging",
    kind: "staging",
    baseUrl: "https://staging.northwind.io",
    apiUrl: "https://api.staging.northwind.io",
    status: "degraded",
    latencyMs: 268,
    uptime: 98.4,
    concurrencyLimit: 12,
    activeRuns: 2,
    updatedAt: iso(-45),
    variables: [
      { id: "v7", key: "BASE_URL", value: "https://staging.northwind.io", secret: false, scope: "global" },
      { id: "v8", key: "SSO_SECRET", value: "••••••••••••", secret: true, scope: "global" },
    ],
  },
  {
    id: "env-prod",
    name: "Production",
    kind: "production",
    baseUrl: "https://app.northwind.io",
    apiUrl: "https://api.northwind.io",
    status: "healthy",
    latencyMs: 62,
    uptime: 99.99,
    concurrencyLimit: 4,
    activeRuns: 0,
    updatedAt: iso(-1400),
    variables: [
      { id: "v9", key: "BASE_URL", value: "https://app.northwind.io", secret: false, scope: "global" },
      { id: "v10", key: "SMOKE_ONLY", value: "true", secret: false, scope: "global" },
      { id: "v11", key: "PROD_READONLY_TOKEN", value: "••••••••••••", secret: true, scope: "global" },
    ],
  },
];

export const browsers: BrowserTarget[] = [
  { id: "br-chrome-desktop", engine: "chrome", label: "Chrome 128 · Desktop", version: "128.0", channel: "stable", viewportClass: "desktop", width: 1920, height: 1080, headless: true, available: true, activeSessions: 4, maxSessions: 12 },
  { id: "br-chrome-tablet", engine: "chrome", label: "Chrome 128 · Tablet", version: "128.0", channel: "stable", viewportClass: "tablet", width: 1024, height: 1366, headless: true, available: true, activeSessions: 1, maxSessions: 6 },
  { id: "br-edge-desktop", engine: "edge", label: "Edge 128 · Desktop", version: "128.0", channel: "stable", viewportClass: "desktop", width: 1600, height: 900, headless: true, available: true, activeSessions: 2, maxSessions: 8 },
  { id: "br-firefox-desktop", engine: "firefox", label: "Firefox 130 · Desktop", version: "130.0", channel: "stable", viewportClass: "desktop", width: 1440, height: 900, headless: true, available: true, activeSessions: 1, maxSessions: 6 },
  { id: "br-firefox-mobile", engine: "firefox", label: "Firefox 130 · Mobile", version: "130.0", channel: "beta", viewportClass: "mobile", width: 412, height: 915, headless: true, available: false, activeSessions: 0, maxSessions: 4 },
  { id: "br-safari-desktop", engine: "safari", label: "Safari 18 · Desktop", version: "18.0", channel: "stable", viewportClass: "desktop", width: 1680, height: 1050, headless: false, available: true, activeSessions: 1, maxSessions: 3 },
  { id: "br-safari-mobile", engine: "safari", label: "Safari 18 · Mobile", version: "18.0", channel: "stable", viewportClass: "mobile", width: 390, height: 844, headless: false, available: true, activeSessions: 0, maxSessions: 3 },
  { id: "br-custom", engine: "chrome", label: "Chrome · Custom 2560×1440", version: "128.0", channel: "dev", viewportClass: "custom", width: 2560, height: 1440, headless: true, available: true, activeSessions: 0, maxSessions: 2 },
];

export const devices: DeviceTarget[] = [
  { id: "dev-pixel-8", kind: "pixel", name: "Google Pixel 8 Pro", os: "Android", osVersion: "15", width: 412, height: 892, pixelRatio: 2.6, status: "available", location: "eu-west-1" },
  { id: "dev-pixel-7", kind: "pixel", name: "Google Pixel 7", os: "Android", osVersion: "14", width: 412, height: 915, pixelRatio: 2.6, status: "busy", location: "eu-west-1" },
  { id: "dev-galaxy-s24", kind: "samsung", name: "Samsung Galaxy S24 Ultra", os: "Android", osVersion: "14", width: 480, height: 1040, pixelRatio: 3, status: "available", location: "us-east-1" },
  { id: "dev-galaxy-tab", kind: "samsung", name: "Samsung Galaxy Tab S9", os: "Android", osVersion: "14", width: 800, height: 1280, pixelRatio: 2, status: "available", location: "us-east-1" },
  { id: "dev-android-generic", kind: "android", name: "Android Emulator (API 35)", os: "Android", osVersion: "15", width: 393, height: 851, pixelRatio: 2.75, status: "available", location: "local-grid" },
  { id: "dev-iphone-15", kind: "iphone", name: "iPhone 15 Pro", os: "iOS", osVersion: "18.1", width: 393, height: 852, pixelRatio: 3, status: "available", location: "eu-central-1" },
  { id: "dev-iphone-se", kind: "iphone", name: "iPhone SE (3rd gen)", os: "iOS", osVersion: "17.6", width: 375, height: 667, pixelRatio: 2, status: "offline", location: "eu-central-1" },
  { id: "dev-ipad-air", kind: "ipad", name: "iPad Air (M2)", os: "iPadOS", osVersion: "18.0", width: 820, height: 1180, pixelRatio: 2, status: "available", location: "eu-central-1" },
  { id: "dev-custom", kind: "custom", name: "Custom 1080×2400 · AOSP", os: "Android", osVersion: "13", width: 360, height: 800, pixelRatio: 3, status: "available", location: "local-grid" },
];

/* ------------------------------------------------------------------ */
/* Suites                                                              */
/* ------------------------------------------------------------------ */

const suiteSeeds: [string, string, string, string][] = [
  ["Checkout End-to-End", "ATL", "prj-atlas-api", "Full payment journey from cart to receipt across card and wallet rails."],
  ["Authentication & SSO", "VAULT", "prj-vault-identity", "Login, MFA, SAML and OIDC flows including session expiry handling."],
  ["Payments API Contract", "ATL", "prj-atlas-api", "Contract-level verification of the payments REST surface and webhooks."],
  ["Console Regression Pack", "NIM", "prj-nimbus-console", "Broad regression sweep over the operator console UI."],
  ["Mobile Onboarding", "ORI", "prj-orion-mobile", "First-run onboarding on Android and iOS handsets."],
  ["Data Pipeline Validation", "HEL", "prj-helios-data", "Ingestion, transformation and reconciliation checks."],
  ["Billing Legacy Smoke", "LEG", "prj-legacy-billing", "Minimal smoke coverage on the deprecated billing engine."],
  ["Performance Baseline", "NIM", "prj-nimbus-console", "k6 load profiles for the console API gateway."],
  ["Accessibility Audit", "NIM", "prj-nimbus-console", "WCAG 2.2 AA sweep on primary operator workflows."],
  ["Notifications & Email", "ATL", "prj-atlas-api", "Transactional email, webhook fan-out and template rendering."],
  ["Search & Filtering", "NIM", "prj-nimbus-console", "Query, facet and pagination behaviour across large datasets."],
  ["Tenant Provisioning", "VAULT", "prj-vault-identity", "Organization creation, seat allocation and teardown."],
];

export const suites: TestSuite[] = suiteSeeds.map(([name, key, projectId, description], i) => {
  const rnd = seeded(1000 + i);
  const success = 62 + Math.round(rnd() * 36);
  return {
    id: `suite-${i + 1}`,
    key: `${key}-S${String(i + 1).padStart(2, "0")}`,
    name,
    description,
    projectId,
    status: i === 6 ? "deprecated" : i === 11 ? "draft" : "active",
    priority: (["critical", "high", "medium", "low"] as const)[i % 4],
    owner: owners[i % owners.length],
    tags: [
      ["e2e", "payments"],
      ["auth", "security"],
      ["api", "contract"],
      ["regression", "ui"],
      ["mobile", "onboarding"],
      ["data", "etl"],
      ["smoke", "legacy"],
      ["performance", "k6"],
      ["a11y", "wcag"],
      ["email", "webhooks"],
      ["ui", "search"],
      ["provisioning", "tenancy"],
    ][i],
    runner: runners[i % runners.length],
    caseCount: 8 + Math.round(rnd() * 54),
    executionCount: 40 + Math.round(rnd() * 900),
    successRate: success,
    averageDurationSeconds: 90 + Math.round(rnd() * 1500),
    lastExecutedAt: iso(-(20 + i * 137)),
    createdAt: iso(-(60_000 + i * 4000)),
    updatedAt: iso(-(300 + i * 220)),
  };
});

/* ------------------------------------------------------------------ */
/* Steps + cases                                                       */
/* ------------------------------------------------------------------ */

const stepBlueprint: [StepAction, string, string | undefined][] = [
  ["open-url", "Open the storefront checkout page", "{{BASE_URL}}/checkout"],
  ["assert-title", "Verify the document title", "Checkout · Northwind"],
  ["type", "Enter the customer email address", "qa.automation@northwind.io"],
  ["click", "Continue to the payment step", undefined],
  ["assert-visibility", "Payment method selector is visible", undefined],
  ["type", "Enter the test card number", "4242 4242 4242 4242"],
  ["take-screenshot", "Capture the completed payment form", undefined],
  ["click", "Submit the payment", undefined],
  ["wait", "Wait for the payment confirmation event", "network-idle"],
  ["assert-text", "Order confirmation message is displayed", "Payment successful"],
  ["api-request", "Verify the order via the payments API", "GET /v1/orders/{{orderId}}"],
  ["database-validation", "Reconcile the ledger entry", "SELECT status FROM ledger WHERE order_id = :id"],
  ["email-validation", "Confirm the receipt email was delivered", "receipt@northwind.io"],
];

function buildSteps(seed: number, count: number): TestStep[] {
  const rnd = seeded(seed);
  return Array.from({ length: count }).map((_, i) => {
    const [action, description, value] = stepBlueprint[i % stepBlueprint.length];
    return {
      id: `step-${seed}-${i + 1}`,
      order: i + 1,
      action,
      description,
      target: action === "open-url" ? value : `checkout.${action.replace(/-/g, "_")}`,
      locator:
        action === "open-url" || action === "api-request"
          ? undefined
          : { strategy: (["test-id", "css", "role", "text"] as const)[i % 4], value: `[data-testid="checkout-${i + 1}"]` },
      value,
      expectedResult:
        action.startsWith("assert") ? `${description} passes without retries` : undefined,
      screenshot: i % 4 === 0,
      retry: i % 5 === 0 ? 2 : 0,
      timeoutMs: 5000 + (i % 3) * 5000,
      delayMs: i % 6 === 0 ? 250 : 0,
      assertions: action.startsWith("assert")
        ? [
            {
              id: `assert-${seed}-${i}`,
              type: "contains" as const,
              target: "text",
              expected: value ?? "expected value",
            },
          ]
        : [],
      variables: (i === 2 ? { customerEmail: "qa.automation@northwind.io" } : {}) as Record<string, string>,
      conditions:
        i === 7
          ? [{ id: `cond-${seed}-${i}`, when: "walletEnabled", operator: "is-true" as const }]
          : [],
      loop: i === 5 ? { kind: "count" as const, count: 3 } : undefined,
      disabled: rnd() > 0.94,
    };
  });
}

const caseTitles = [
  "Guest checkout with a valid credit card",
  "Checkout is blocked when the card is expired",
  "Apply a promotional code at the payment step",
  "Wallet payment falls back to card on failure",
  "Session expiry redirects to the sign-in page",
  "MFA challenge accepts a valid TOTP code",
  "SAML assertion with an unknown issuer is rejected",
  "Webhook retries follow the exponential backoff policy",
  "Search returns paginated results under 400ms",
  "Bulk export produces a well-formed CSV",
  "Onboarding wizard resumes after an app restart",
  "Screen reader announces validation errors",
  "Ledger reconciliation matches the payment provider",
  "Rate limiting returns 429 with a Retry-After header",
  "Tenant deletion removes all workspace artifacts",
  "Offline mode queues actions and syncs on reconnect",
];

export const testCases: TestCase[] = caseTitles.flatMap((title, i) =>
  Array.from({ length: 2 }).map((_, j) => {
    const idx = i * 2 + j;
    const rnd = seeded(5000 + idx);
    const suite = suites[idx % suites.length];
    return {
      id: `case-${idx + 1}`,
      key: `${suite.key}-C${String(idx + 1).padStart(3, "0")}`,
      suiteId: suite.id,
      title: j === 0 ? title : `${title} (mobile viewport)`,
      description:
        "Verifies the documented acceptance criteria end to end, including negative branches and observable side effects.",
      priority: (["critical", "high", "medium", "low"] as const)[idx % 4],
      status: idx % 11 === 0 ? "draft" : "active",
      category: ["Functional", "Integration", "Regression", "Smoke", "Performance", "Accessibility"][idx % 6],
      module: ["Checkout", "Identity", "Payments", "Console", "Onboarding", "Data"][idx % 6],
      feature: ["Card payments", "Single sign-on", "Webhooks", "Search", "Wizard", "Reconciliation"][idx % 6],
      tags: ["e2e", suite.tags[0], j === 0 ? "desktop" : "mobile"],
      preconditions: [
        "A seeded tenant exists with an active billing plan",
        "The automation service account is provisioned",
        "Feature flag `checkout_v3` is enabled",
      ],
      expectedResults: [
        "The workflow completes without unhandled errors",
        "All assertions pass on the first attempt",
        "Side effects are observable in the API and the ledger",
      ],
      attachments:
        idx % 5 === 0
          ? [
              {
                id: `att-${idx}`,
                name: "acceptance-criteria.pdf",
                sizeBytes: 148_221,
                contentType: "application/pdf",
                url: `/artifacts/case-${idx + 1}/acceptance-criteria.pdf`,
              },
            ]
          : [],
      steps: buildSteps(9000 + idx, 6 + (idx % 7)),
      customFields: [
        { id: `cf-${idx}-1`, key: "jiraKey", label: "Jira issue", value: `QA-${1200 + idx}`, type: "text" },
        { id: `cf-${idx}-2`, key: "riskScore", label: "Risk score", value: String(1 + (idx % 5)), type: "number" },
      ],
      estimatedDurationSeconds: 45 + Math.round(rnd() * 400),
      automationStatus: (["automated", "automated", "semi-automated", "manual", "not-automated"] as const)[idx % 5],
      runner: suite.runner,
      owner: owners[idx % owners.length],
      lastResult: (["passed", "passed", "failed", "skipped", "blocked", "flaky"] as const)[idx % 6],
      flaky: idx % 9 === 0,
      createdAt: iso(-(40_000 + idx * 600)),
      updatedAt: iso(-(200 + idx * 90)),
    };
  }),
);

/* ------------------------------------------------------------------ */
/* Plans                                                               */
/* ------------------------------------------------------------------ */

export const plans: TestPlan[] = [
  { id: "plan-1", name: "Release 2026.8 · Regression", description: "Full regression gate for the August release train.", milestone: "2026.8", suiteIds: ["suite-1", "suite-2", "suite-4", "suite-11"], environmentId: "env-staging", browserIds: ["br-chrome-desktop", "br-edge-desktop", "br-safari-desktop"], deviceIds: ["dev-pixel-8"], status: "in-progress", coverage: 78.4, ownerName: "Rita Kovac", startsAt: iso(-6000), endsAt: iso(9000) },
  { id: "plan-2", name: "Payments Hardening", description: "Focused negative and edge-case coverage for the payments rails.", milestone: "2026.8", suiteIds: ["suite-1", "suite-3", "suite-10"], environmentId: "env-test", browserIds: ["br-chrome-desktop"], deviceIds: [], status: "planned", coverage: 41.2, ownerName: "Omar Haddad", startsAt: iso(2000), endsAt: iso(20000) },
  { id: "plan-3", name: "Mobile Certification", description: "Device-lab certification across Android and iOS handsets.", milestone: "2026.9", suiteIds: ["suite-5"], environmentId: "env-test", browserIds: ["br-safari-mobile"], deviceIds: ["dev-pixel-8", "dev-iphone-15", "dev-galaxy-s24"], status: "planned", coverage: 26.7, ownerName: "Tomás Reyes", startsAt: iso(4000), endsAt: iso(28000) },
  { id: "plan-4", name: "Accessibility Conformance", description: "WCAG 2.2 AA conformance evidence for the annual audit.", milestone: "Audit", suiteIds: ["suite-9"], environmentId: "env-staging", browserIds: ["br-chrome-desktop", "br-firefox-desktop"], deviceIds: [], status: "on-hold", coverage: 54.9, ownerName: "Marta Lindqvist", startsAt: iso(-20000), endsAt: iso(-1000) },
  { id: "plan-5", name: "Q2 Performance Baseline", description: "Signed-off latency and throughput baseline.", milestone: "2026.Q2", suiteIds: ["suite-8"], environmentId: "env-prod", browserIds: ["br-chrome-desktop"], deviceIds: [], status: "completed", coverage: 92.1, ownerName: "Dana Whitfield", startsAt: iso(-90000), endsAt: iso(-60000) },
];

/* ------------------------------------------------------------------ */
/* Runs                                                                */
/* ------------------------------------------------------------------ */

const states: TestRun["state"][] = [
  "running", "running", "queued", "completed", "failed", "completed", "cancelled",
  "completed", "retrying", "completed", "failed", "completed", "waiting", "completed",
  "completed", "failed", "completed", "completed", "starting", "completed",
];

export const runs: TestRun[] = Array.from({ length: 42 }).map((_, i) => {
  const rnd = seeded(7000 + i);
  const suite = suites[i % suites.length];
  const env = environments[i % environments.length];
  const browser = browsers[i % browsers.length];
  const state = i < states.length ? states[i] : rnd() > 0.22 ? "completed" : "failed";
  const total = 18 + Math.round(rnd() * 120);
  const failed = state === "failed" ? 3 + Math.round(rnd() * 12) : Math.round(rnd() * 4);
  const skipped = Math.round(rnd() * 6);
  const blocked = Math.round(rnd() * 3);
  const flaky = Math.round(rnd() * 4);
  const progress = state === "completed" || state === "failed" ? 100 : 20 + Math.round(rnd() * 70);
  const passed = Math.max(0, Math.round((total - failed - skipped - blocked) * (progress / 100)));
  const duration = 60_000 + Math.round(rnd() * 2_400_000);
  return {
    id: `run-${1000 + i}`,
    number: 4820 - i,
    suiteId: suite.id,
    suiteName: suite.name,
    planId: i % 4 === 0 ? plans[i % plans.length].id : undefined,
    projectId: suite.projectId,
    state,
    trigger: (["manual", "schedule", "git-push", "pull-request", "api"] as const)[i % 5],
    triggeredBy: owners[i % owners.length],
    runner: suite.runner,
    environmentId: env.id,
    environmentName: env.name,
    browserId: browser.id,
    browserLabel: browser.label,
    deviceId: i % 6 === 0 ? devices[i % devices.length].id : undefined,
    branch: i % 3 === 0 ? "main" : `feature/QA-${1200 + i}`,
    commitSha: `${(0x1f0a2b + i * 7919).toString(16).padStart(7, "0")}`,
    totals: { total, passed, failed, blocked, skipped, flaky },
    progressPercent: progress,
    currentStep:
      state === "running" || state === "retrying"
        ? stepBlueprint[i % stepBlueprint.length][1]
        : undefined,
    startedAt: iso(-(15 + i * 73)),
    finishedAt: state === "completed" || state === "failed" || state === "cancelled" ? iso(-(15 + i * 73) + duration / 60_000) : undefined,
    durationMs: duration,
    resources: {
      cpuPercent: 18 + Math.round(rnd() * 70),
      memoryMb: 480 + Math.round(rnd() * 2600),
      memoryLimitMb: 4096,
      networkKbps: 220 + Math.round(rnd() * 3400),
    },
    artifactCount: 4 + Math.round(rnd() * 28),
  };
});

export function buildLogs(runId: string, count = 60): ExecutionLogEntry[] {
  const rnd = seeded(runId.length * 977);
  const sources = ["runner", "browser", "network", "assert", "grid", "api"];
  const messages = [
    "Session created on grid node eu-west-1c",
    "Navigating to {{BASE_URL}}/checkout",
    "Element [data-testid=\"checkout-email\"] resolved in 42ms",
    "Filling input with masked value ••••••••",
    "POST /v1/payments → 201 Created (214ms)",
    "Assertion passed: text contains \"Payment successful\"",
    "Retrying step 8 after transient timeout (attempt 2/3)",
    "Screenshot captured → artifacts/step-08.png",
    "Console warning: deprecated API `paymentRequest.show`",
    "Assertion failed: expected \"Payment successful\" to be visible",
    "Network idle reached after 1,204ms",
    "Trace written → artifacts/trace.zip",
  ];
  return Array.from({ length: count }).map((_, i) => {
    const r = rnd();
    return {
      id: `${runId}-log-${i}`,
      timestamp: iso(-count + i),
      level: r > 0.94 ? "error" : r > 0.84 ? "warn" : r > 0.4 ? "info" : "debug",
      source: sources[i % sources.length],
      message: messages[i % messages.length],
    };
  });
}

export function buildTimeline(runId: string): ExecutionTimelineEvent[] {
  const base: [ExecutionTimelineEvent["state"], string, string][] = [
    ["queued", "Queued", "Position 3 in the execution queue"],
    ["starting", "Provisioning runner", "Allocating a Chrome 128 session on eu-west-1c"],
    ["running", "Executing suite", "42 cases dispatched across 6 workers"],
    ["waiting", "Waiting on environment", "Staging returned 503 — backing off for 30s"],
    ["retrying", "Retrying failed cases", "3 cases requeued with 2 attempts each"],
    ["completed", "Run completed", "Artifacts uploaded and retained for 30 days"],
  ];
  return base.map(([state, label, detail], i) => ({
    id: `${runId}-tl-${i}`,
    state,
    label,
    detail,
    at: iso(-40 + i * 6),
    durationMs: 6000 + i * 24_000,
  }));
}

export function buildStepResults(runId: string, count = 12): ExecutionStepResult[] {
  const rnd = seeded(runId.length * 1237);
  return Array.from({ length: count }).map((_, i) => {
    const r = rnd();
    const status: ResultStatus =
      r > 0.92 ? "failed" : r > 0.86 ? "skipped" : r > 0.8 ? "flaky" : "passed";
    const [action, description] = stepBlueprint[i % stepBlueprint.length];
    return {
      stepId: `${runId}-step-${i + 1}`,
      order: i + 1,
      action,
      description,
      status,
      durationMs: 120 + Math.round(rnd() * 8400),
      screenshotUrl: i % 3 === 0 ? `/artifacts/${runId}/step-${i + 1}.png` : undefined,
      error:
        status === "failed"
          ? 'Expected element [data-testid="confirmation"] to be visible, but it was detached after 10,000ms'
          : undefined,
    };
  });
}

/* ------------------------------------------------------------------ */
/* Queue, schedules, artifacts, reports, AI                            */
/* ------------------------------------------------------------------ */

export const queue: QueueItem[] = Array.from({ length: 7 }).map((_, i) => {
  const suite = suites[(i + 3) % suites.length];
  return {
    id: `q-${i + 1}`,
    position: i + 1,
    suiteName: suite.name,
    environmentName: environments[i % environments.length].name,
    runner: suite.runner,
    browserLabel: browsers[i % browsers.length].label,
    trigger: (["schedule", "git-push", "manual", "pull-request", "api"] as const)[i % 5],
    requestedBy: owners[i % owners.length],
    queuedAt: iso(-(2 + i * 3)),
    estimatedStartInSeconds: 30 + i * 95,
    priority: (["critical", "high", "medium", "low"] as const)[i % 4],
    state: i === 0 ? "starting" : i === 3 ? "waiting" : "queued",
  };
});

export const schedules: Schedule[] = [
  { id: "sch-1", name: "Nightly regression", suiteId: "suite-4", suiteName: "Console Regression Pack", cadence: "daily", cronExpression: "0 2 * * *", humanCadence: "Every day at 02:00", timezone: "Europe/Stockholm", triggers: ["schedule"], environmentId: "env-staging", environmentName: "Staging", browserIds: ["br-chrome-desktop", "br-edge-desktop"], enabled: true, lastRunAt: iso(-960), nextRunAt: iso(480), lastResult: "passed", owner: "Rita Kovac" },
  { id: "sch-2", name: "Checkout smoke on push", suiteId: "suite-1", suiteName: "Checkout End-to-End", cadence: "cron", cronExpression: "*/30 * * * *", humanCadence: "Every 30 minutes", timezone: "UTC", triggers: ["git-push", "pull-request"], environmentId: "env-test", environmentName: "Testing", browserIds: ["br-chrome-desktop"], enabled: true, lastRunAt: iso(-22), nextRunAt: iso(8), lastResult: "failed", owner: "Omar Haddad" },
  { id: "sch-3", name: "Weekly accessibility audit", suiteId: "suite-9", suiteName: "Accessibility Audit", cadence: "weekly", cronExpression: "0 5 * * 1", humanCadence: "Mondays at 05:00", timezone: "Europe/Stockholm", triggers: ["schedule", "manual"], environmentId: "env-staging", environmentName: "Staging", browserIds: ["br-firefox-desktop"], enabled: true, lastRunAt: iso(-5800), nextRunAt: iso(3600), lastResult: "passed", owner: "Marta Lindqvist" },
  { id: "sch-4", name: "Monthly performance baseline", suiteId: "suite-8", suiteName: "Performance Baseline", cadence: "monthly", cronExpression: "0 3 1 * *", humanCadence: "1st of the month at 03:00", timezone: "UTC", triggers: ["schedule", "api"], environmentId: "env-prod", environmentName: "Production", browserIds: ["br-chrome-desktop"], enabled: false, lastRunAt: iso(-42000), nextRunAt: iso(2600), lastResult: "passed", owner: "Dana Whitfield" },
  { id: "sch-5", name: "Mobile onboarding certification", suiteId: "suite-5", suiteName: "Mobile Onboarding", cadence: "daily", cronExpression: "0 6 * * *", humanCadence: "Every day at 06:00", timezone: "America/Bogota", triggers: ["schedule"], environmentId: "env-test", environmentName: "Testing", browserIds: ["br-safari-mobile"], enabled: true, lastRunAt: iso(-1200), nextRunAt: iso(700), lastResult: "flaky", owner: "Tomás Reyes" },
  { id: "sch-6", name: "Pre-release identity gate", suiteId: "suite-2", suiteName: "Authentication & SSO", cadence: "cron", cronExpression: "0 */4 * * *", humanCadence: "Every 4 hours", timezone: "UTC", triggers: ["schedule", "pull-request", "api"], environmentId: "env-staging", environmentName: "Staging", browserIds: ["br-chrome-desktop", "br-safari-desktop"], enabled: true, lastRunAt: iso(-140), nextRunAt: iso(100), lastResult: "passed", owner: "Rita Kovac" },
];

const artifactKinds: ArtifactKind[] = [
  "screenshot", "video", "console-log", "network-log", "har", "download", "upload",
];

export const artifacts: Artifact[] = Array.from({ length: 48 }).map((_, i) => {
  const rnd = seeded(3300 + i);
  const kind = artifactKinds[i % artifactKinds.length];
  const run = runs[i % runs.length];
  const ext = { screenshot: "png", video: "webm", "console-log": "log", "network-log": "json", har: "har", download: "csv", upload: "pdf" }[kind];
  return {
    id: `art-${i + 1}`,
    runId: run.id,
    runNumber: run.number,
    kind,
    name: `${kind}-${String(i + 1).padStart(3, "0")}.${ext}`,
    sizeBytes: Math.round(12_000 + rnd() * 48_000_000),
    contentType: kind === "video" ? "video/webm" : kind === "screenshot" ? "image/png" : "application/octet-stream",
    url: `/artifacts/${run.id}/${kind}-${i + 1}.${ext}`,
    caseKey: testCases[i % testCases.length].key,
    createdAt: iso(-(30 + i * 61)),
    retainedUntil: iso(43_200 - i * 61),
  };
});

export const reports: AutomationReport[] = [
  { id: "rep-1", name: "Executive automation summary — July", type: "executive", description: "Portfolio-level pass rate, coverage and stability for leadership review.", scope: "All projects · 30 days", generatedAt: iso(-720), generatedBy: "Dana Whitfield", formats: ["pdf", "excel"], sizeKb: 1842, scheduled: true },
  { id: "rep-2", name: "Release 2026.8 execution report", type: "execution", description: "Case-by-case results for the release regression gate.", scope: "Plan: Release 2026.8", generatedAt: iso(-190), generatedBy: "Rita Kovac", formats: ["pdf", "excel", "csv"], sizeKb: 5120, scheduled: false },
  { id: "rep-3", name: "Stability trend — 90 days", type: "trend", description: "Pass rate, flake rate and duration trends over the quarter.", scope: "All suites · 90 days", generatedAt: iso(-2600), generatedBy: "Automation Scheduler", formats: ["pdf", "csv"], sizeKb: 964, scheduled: true },
  { id: "rep-4", name: "Regression delta vs 2026.7", type: "regression", description: "Newly failing and newly passing cases against the previous release.", scope: "2026.8 vs 2026.7", generatedAt: iso(-410), generatedBy: "Omar Haddad", formats: ["pdf", "excel"], sizeKb: 733, scheduled: false },
  { id: "rep-5", name: "k6 performance baseline", type: "performance", description: "Latency percentiles, throughput and error budget consumption.", scope: "Suite: Performance Baseline", generatedAt: iso(-5000), generatedBy: "Automation Scheduler", formats: ["pdf", "csv"], sizeKb: 2260, scheduled: true },
  { id: "rep-6", name: "Mobile certification evidence", type: "execution", description: "Device-lab evidence pack including screenshots and videos.", scope: "Plan: Mobile Certification", generatedAt: iso(-9000), generatedBy: "Tomás Reyes", formats: ["pdf"], sizeKb: 15_820, scheduled: false },
];

export const suggestions: AiSuggestion[] = [
  { id: "sg-1", kind: "missing-test", title: "No coverage for expired-card decline on wallet payments", detail: "Wallet rails have 14 positive cases but no decline path. Production logs show 2.1% of wallet payments decline.", impact: "high", confidence: 0.92, affected: ["Checkout End-to-End", "Payments API Contract"], recommendation: "Generate a negative case asserting the decline banner and the ledger rollback." },
  { id: "sg-2", kind: "duplicate-test", title: "4 near-identical login cases across two suites", detail: "Cases VAULT-S02-C005, C018, C031 and ATL-S01-C044 differ only in viewport width.", impact: "medium", confidence: 0.87, affected: ["Authentication & SSO"], estimatedSavingSeconds: 320, recommendation: "Merge into one parameterised case driven by the browser matrix." },
  { id: "sg-3", kind: "flaky-test", title: "Checkout confirmation assertion flakes at 11.4%", detail: "The confirmation banner assertion races the network-idle wait on slower grid nodes.", impact: "high", confidence: 0.95, affected: ["Checkout End-to-End"], recommendation: "Replace the fixed wait with an explicit visibility assertion and raise the timeout to 15s." },
  { id: "sg-4", kind: "slow-test", title: "Data pipeline validation runs 6.8× longer than the suite median", detail: "Reconciliation polls every 500ms for up to 12 minutes.", impact: "medium", confidence: 0.81, affected: ["Data Pipeline Validation"], estimatedSavingSeconds: 540, recommendation: "Subscribe to the completion webhook instead of polling." },
  { id: "sg-5", kind: "unused-test", title: "9 cases in the legacy billing suite have not run in 120 days", detail: "The suite is deprecated but still consumes grid capacity when triggered manually.", impact: "low", confidence: 0.78, affected: ["Billing Legacy Smoke"], estimatedSavingSeconds: 210, recommendation: "Archive the suite and keep a single smoke case as a canary." },
  { id: "sg-6", kind: "optimization", title: "Raise parallelism to 12 on the testing environment", detail: "Average queue wait is 4m12s while the environment sits at 38% concurrency utilisation.", impact: "high", confidence: 0.9, affected: ["Testing environment"], estimatedSavingSeconds: 1500, recommendation: "Increase the worker pool and shard the regression pack by file." },
];

export const executionTrend = Array.from({ length: 30 }).map((_, i) => {
  const rnd = seeded(220 + i);
  const passed = 180 + Math.round(rnd() * 170);
  return {
    date: day(i - 29),
    passed,
    failed: 6 + Math.round(rnd() * 34),
    skipped: 2 + Math.round(rnd() * 18),
  };
});

export const durationTrend = Array.from({ length: 30 }).map((_, i) => {
  const rnd = seeded(760 + i);
  const avg = 210 + Math.round(rnd() * 120);
  return { date: day(i - 29), averageSeconds: avg, p95Seconds: avg + 120 + Math.round(rnd() * 260) };
});

export const flakyCases = testCases
  .filter((c) => c.flaky)
  .slice(0, 6)
  .map((c, i) => ({
    caseKey: c.key,
    title: c.title,
    flakeRate: 4.2 + i * 1.9,
    runs: 120 - i * 11,
  }));
