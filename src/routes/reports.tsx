import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export const Route = createFileRoute("/reports")({
  head: () => ({
    meta: [
      { title: "Reports — AI Software Assurance Platform" },
      { name: "description", content: "Executive, developer, security and compliance reporting with export pipelines." },
      { property: "og:title", content: "Reports — AI Software Assurance Platform" },
      { property: "og:description", content: "Executive, developer, security and compliance reporting with export pipelines." },
    ],
  }),
  component: () => (
    <AppShell>
      <ModulePlaceholder
        title="Reports"
        description="Executive, developer, security and compliance reporting with export pipelines."
        volume={5}
        scope={["PDF Export", "Excel Export", "CSV Export", "Executive Report", "Developer Report", "Security Report", "Compliance Report", "Scheduled Delivery"]}
      />
    </AppShell>
  ),
});
