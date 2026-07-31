/**
 * Action Dispatcher — the single execution seam for the Home "AI Suggested
 * Actions" launcher.
 *
 * The UI never decides where to go: it asks the dispatcher to execute an
 * action id, and the dispatcher resolves the workspace state (projects,
 * running scans, unresolved findings, remediation progress) into a concrete
 * outcome — start a wizard, launch a job, resume a mission, or open an
 * existing module with the exact tab/filter context.
 *
 * Swap this in-memory adapter for an HTTP adapter later: the contract in
 * `./types` is all the UI depends on.
 */
import type {
  ActionDispatcherService,
  ActionOutcome,
  ActionStatus,
  ActionTarget,
  SuggestedAction,
  WorkspaceState,
} from "./types";

const delay = <T,>(value: T, ms = 220): Promise<T> =>
  new Promise((resolve) => setTimeout(() => resolve(value), ms));

/** Simulated workspace projection — replaced by a real API read later. */
const workspace: WorkspaceState = {
  hasProject: true,
  projectCount: 3,
  activeProjectId: "prj-northwind",
  activeProjectName: "northwind-commerce.com",
  activeScan: { id: "scan-4821", module: "security", label: "Security scan #4821", progress: 62 },
  runningAutomationRunId: null,
  criticalFindings: 3,
  highFindings: 7,
  accessibilityIssues: 6,
  seoIssues: 14,
  performanceIssues: 2,
  remediationProgress: 78,
  releaseReadiness: 91,
  lastReportAt: new Date(Date.now() - 240 * 60_000).toISOString(),
  latestReportReady: true,
};

interface ActionDefinition {
  id: string;
  label: string;
  icon: string;
  category: SuggestedAction["category"];
  available: boolean;
  /** Resolves the live card presentation from the workspace projection. */
  present: (w: WorkspaceState) => {
    description: string;
    status: ActionStatus;
    statusDetail: string;
    contextLabel: string;
    priority: number;
  };
  /** Resolves what actually happens on click. */
  execute: (w: WorkspaceState) => ActionOutcome;
}

const to = (href: string, search?: ActionTarget["search"]): ActionTarget => ({ href, search });

const onboarding = (actionId: string): ActionOutcome => ({
  actionId,
  mode: "wizard",
  title: "Let's connect a project first",
  message: "Starting the project onboarding wizard — add a target, then I'll run this action automatically.",
  target: to("/projects", { wizard: "new-project", intent: actionId }),
});

const definitions: ActionDefinition[] = [
  {
    id: "analyze",
    label: "Analyze my website",
    icon: "Globe",
    category: "analysis",
    available: true,
    present: (w) => ({
      description: w.hasProject
        ? `Full-stack audit across quality, security, SEO and performance for ${w.activeProjectName}.`
        : "Connect your first target and I'll run a full assurance pass end to end.",
      status: w.activeScan ? "running" : w.hasProject ? "ready" : "attention",
      statusDetail: w.activeScan ? `${w.activeScan.progress}% complete` : w.hasProject ? "Ready to launch" : "No project yet",
      contextLabel: w.hasProject ? (w.activeProjectName ?? "") : "Setup required",
      priority: 10,
    }),
    execute: (w) => {
      if (!w.hasProject) return onboarding("analyze");
      if (w.activeScan)
        return {
          actionId: "analyze",
          mode: "resume",
          title: "Resuming your active analysis",
          message: `${w.activeScan.label} is ${w.activeScan.progress}% complete — opening live monitoring.`,
          target: to("/security/scans", { scanId: w.activeScan.id }),
        };
      return {
        actionId: "analyze",
        mode: "launch",
        title: "Analysis launched",
        message: `Full assurance pass queued for ${w.activeProjectName}.`,
        target: to("/projects/" + (w.activeProjectId ?? ""), { tab: "analysis" }),
      };
    },
  },
  {
    id: "smoke",
    label: "Run Smoke Testing",
    icon: "FlaskConical",
    category: "testing",
    available: true,
    present: (w) => ({
      description: "Validate critical user journeys before every deploy.",
      status: w.runningAutomationRunId ? "running" : w.hasProject ? "ready" : "attention",
      statusDetail: w.runningAutomationRunId ? "Run in progress" : "Smoke plan ready",
      contextLabel: "Automation · Plans",
      priority: 30,
    }),
    execute: (w) => {
      if (!w.hasProject) return onboarding("smoke");
      if (w.runningAutomationRunId)
        return {
          actionId: "smoke",
          mode: "resume",
          title: "Smoke run already in progress",
          message: "Opening the live execution console.",
          target: to("/automation/runs", { runId: w.runningAutomationRunId }),
        };
      return {
        actionId: "smoke",
        mode: "launch",
        title: "Smoke plan queued",
        message: "Critical-path journeys are executing in the automation queue.",
        target: to("/automation/queue", { type: "smoke" }),
      };
    },
  },
  {
    id: "security",
    label: "Run Security Scan",
    icon: "ShieldCheck",
    category: "security",
    available: true,
    present: (w) => ({
      description: "SAST, DAST, dependency and secret detection in one pass.",
      status: w.activeScan?.module === "security" ? "running" : "ready",
      statusDetail: w.activeScan?.module === "security" ? `${w.activeScan.progress}% complete` : "Ready to launch",
      contextLabel: "Security Center · Scans",
      priority: 20,
    }),
    execute: (w) => {
      if (!w.hasProject) return onboarding("security");
      if (w.activeScan?.module === "security")
        return {
          actionId: "security",
          mode: "resume",
          title: "Resuming security scan",
          message: `${w.activeScan.label} is ${w.activeScan.progress}% complete.`,
          target: to("/security/scans", { scanId: w.activeScan.id }),
        };
      return {
        actionId: "security",
        mode: "launch",
        title: "Security scan queued",
        message: "Full attack-surface scan started.",
        target: to("/security/scans", { status: "running" }),
      };
    },
  },
  {
    id: "seo",
    label: "Improve SEO",
    icon: "Search",
    category: "growth",
    available: true,
    present: (w) => ({
      description: "Fix crawlability, indexation and content gaps.",
      status: w.seoIssues > 0 ? "attention" : "completed",
      statusDetail: w.seoIssues > 0 ? `${w.seoIssues} open issues` : "No open issues",
      contextLabel: "SEO Intelligence",
      priority: 50,
    }),
    execute: (w) => {
      if (!w.hasProject) return onboarding("seo");
      return w.seoIssues > 0
        ? {
            actionId: "seo",
            mode: "navigate",
            title: "Opening SEO tasks",
            message: `${w.seoIssues} optimisation tasks are waiting, sorted by impact.`,
            target: to("/seo/tasks", { status: "open", sort: "impact" }),
          }
        : {
            actionId: "seo",
            mode: "launch",
            title: "SEO audit queued",
            message: "No open issues — running a fresh audit to look for new ones.",
            target: to("/seo/audits", { status: "running" }),
          };
    },
  },
  {
    id: "performance",
    label: "Improve Performance",
    icon: "Gauge",
    category: "growth",
    available: true,
    present: (w) => ({
      description: "Diagnose Core Web Vitals and rendering bottlenecks.",
      status: w.performanceIssues > 0 ? "attention" : "completed",
      statusDetail: w.performanceIssues > 0 ? `${w.performanceIssues} vitals failing` : "All vitals passing",
      contextLabel: "SEO · Core Web Vitals",
      priority: 45,
    }),
    execute: (w) =>
      !w.hasProject
        ? onboarding("performance")
        : {
            actionId: "performance",
            mode: "navigate",
            title: "Opening Core Web Vitals",
            message: "Filtered to the metrics that fail the p75 threshold.",
            target: to("/seo/vitals", { filter: "failing" }),
          },
  },
  {
    id: "a11y",
    label: "Check Accessibility",
    icon: "Accessibility",
    category: "growth",
    available: true,
    present: (w) => ({
      description: "WCAG 2.2 conformance findings with guided fixes.",
      status: w.accessibilityIssues > 0 ? "attention" : "completed",
      statusDetail: w.accessibilityIssues > 0 ? `${w.accessibilityIssues} violations` : "Conformant",
      contextLabel: "SEO · Accessibility",
      priority: 55,
    }),
    execute: (w) =>
      !w.hasProject
        ? onboarding("a11y")
        : {
            actionId: "a11y",
            mode: "navigate",
            title: "Opening accessibility findings",
            message: `${w.accessibilityIssues} violations grouped by WCAG criterion.`,
            target: to("/seo/accessibility", { severity: "serious" }),
          },
  },
  {
    id: "ux",
    label: "Analyze User Experience",
    icon: "MousePointerClick",
    category: "analysis",
    available: true,
    present: () => ({
      description: "Journey friction, layout stability and interaction quality.",
      status: "ready",
      statusDetail: "Latest snapshot available",
      contextLabel: "Code Quality · Hotspots",
      priority: 70,
    }),
    execute: (w) =>
      !w.hasProject
        ? onboarding("ux")
        : {
            actionId: "ux",
            mode: "navigate",
            title: "Opening experience hotspots",
            message: "Showing the journeys with the highest friction score.",
            target: to("/quality", { tab: "hotspots" }),
          },
  },
  {
    id: "report",
    label: "Generate Executive Report",
    icon: "FileBarChart",
    category: "delivery",
    available: true,
    present: (w) => ({
      description: "Board-ready summary of assurance posture.",
      status: w.latestReportReady ? "completed" : "ready",
      statusDetail: w.latestReportReady ? "Latest report ready" : "Ready to generate",
      contextLabel: "Reports · Catalogue",
      priority: 80,
    }),
    execute: (w) =>
      w.latestReportReady
        ? {
            actionId: "report",
            mode: "navigate",
            title: "Opening your latest report",
            message: "The most recent executive summary is ready to share.",
            target: to("/reports", { tab: "generated" }),
          }
        : {
            actionId: "report",
            mode: "launch",
            title: "Report generation started",
            message: "Compiling an executive assurance summary.",
            target: to("/reports", { tab: "catalogue", generate: "executive" }),
          },
  },
  {
    id: "fix",
    label: "Fix Critical Issues",
    icon: "Wrench",
    category: "security",
    available: true,
    present: (w) => ({
      description: "AI-generated patches with verification evidence.",
      status: w.criticalFindings > 0 ? "attention" : w.remediationProgress < 100 ? "running" : "completed",
      statusDetail:
        w.criticalFindings > 0
          ? `${w.criticalFindings} critical · ${w.highFindings} high`
          : `Plan ${w.remediationProgress}% complete`,
      contextLabel: "AI Remediation",
      priority: 5,
    }),
    execute: (w) => {
      if (!w.hasProject) return onboarding("fix");
      if (w.criticalFindings > 0)
        return {
          actionId: "fix",
          mode: "navigate",
          title: "Opening the fix workspace",
          message: `${w.criticalFindings} critical findings loaded with AI patch proposals.`,
          target: to("/remediation/findings", { severity: "critical", status: "open" }),
        };
      return {
        actionId: "fix",
        mode: "resume",
        title: "Resuming your remediation plan",
        message: `Your plan is ${w.remediationProgress}% complete.`,
        target: to("/remediation/roadmap"),
      };
    },
  },
  {
    id: "release",
    label: "Prepare for Production",
    icon: "Rocket",
    category: "delivery",
    available: true,
    present: (w) => ({
      description: "Run the release readiness gates and sign-off.",
      status: w.releaseReadiness >= 100 ? "completed" : w.releaseReadiness >= 80 ? "running" : "attention",
      statusDetail: `Readiness ${w.releaseReadiness}%`,
      contextLabel: "Release Readiness",
      priority: 40,
    }),
    execute: (w) =>
      !w.hasProject
        ? onboarding("release")
        : {
            actionId: "release",
            mode: "resume",
            title: "Resuming release validation",
            message: `Readiness is ${w.releaseReadiness}% — opening the remaining checklist items.`,
            target: to("/release/checklist", { status: "pending" }),
          },
  },
  {
    id: "code",
    label: "Review My Code",
    icon: "Code2",
    category: "analysis",
    available: false,
    present: () => ({
      description: "Repository-wide AI code review. Requires a connected source repository.",
      status: "ready",
      statusDetail: "Connect a repository",
      contextLabel: "Requires source connector",
      priority: 90,
    }),
    execute: () => ({
      actionId: "code",
      mode: "wizard",
      title: "Connect a source repository",
      message: "AI code review needs repository access — opening the integrations setup.",
      target: to("/settings", { tab: "integrations", connector: "source" }),
    }),
  },
  {
    id: "api",
    label: "Analyze API",
    icon: "Network",
    category: "security",
    available: false,
    present: () => ({
      description: "Contract, authz and abuse-case testing for APIs. Requires an API specification.",
      status: "ready",
      statusDetail: "Import a specification",
      contextLabel: "Requires API spec",
      priority: 95,
    }),
    execute: () => ({
      actionId: "api",
      mode: "wizard",
      title: "Import an API specification",
      message: "API testing needs an OpenAPI document — opening the API security workspace.",
      target: to("/security/api", { wizard: "import-spec" }),
    }),
  },
];

function toCard(definition: ActionDefinition, state: WorkspaceState): SuggestedAction {
  const presentation = definition.present(state);
  return {
    id: definition.id,
    label: definition.label,
    icon: definition.icon,
    category: definition.category,
    available: definition.available,
    ...presentation,
  };
}

export const actionDispatcherService: ActionDispatcherService = {
  getWorkspaceState: () => delay({ ...workspace }),

  getSuggestedActions: () =>
    delay(
      definitions
        .map((definition) => toCard(definition, workspace))
        .sort((a, b) => a.priority - b.priority),
    ),

  async dispatch(actionId) {
    const definition = definitions.find((item) => item.id === actionId);
    if (!definition) throw new Error(`Unknown action "${actionId}"`);
    return delay(definition.execute(workspace), 420);
  },
};
