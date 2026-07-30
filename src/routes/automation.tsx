import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export const Route = createFileRoute("/automation")({
  head: () => ({
    meta: [
      { title: "Automation Testing — AI Software Assurance Platform" },
      { name: "description", content: "Professional testing workspace for UI, API, mobile, performance, regression and smoke suites." },
      { property: "og:title", content: "Automation Testing — AI Software Assurance Platform" },
      { property: "og:description", content: "Professional testing workspace for UI, API, mobile, performance, regression and smoke suites." },
    ],
  }),
  component: () => (
    <AppShell>
      <ModulePlaceholder
        title="Automation Testing"
        description="Professional testing workspace for UI, API, mobile, performance, regression and smoke suites."
        volume={2}
        scope={["UI Testing", "API Testing", "Mobile Testing", "Performance Testing", "Regression Testing", "Smoke Testing", "Suites", "Schedules", "Parallel Execution", "Execution History", "Video Recording", "Screenshots", "Logs & Artifacts"]}
      />
    </AppShell>
  ),
});
