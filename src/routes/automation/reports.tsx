import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export const Route = createFileRoute("/automation/reports")({
  head: () => ({
    meta: [
      { title: "Automation Reports — AI Software Assurance Platform" },
      { name: "description", content: "Execution reports, trends and exportable summaries." },
      { property: "og:title", content: "Automation Reports — AI Software Assurance Platform" },
      { property: "og:description", content: "Execution reports, trends and exportable summaries." },
    ],
  }),
  component: () => (
    <ModulePlaceholder
      title="Automation Reports"
      description="Execution reports, trends and exportable summaries."
      volume={2}
      scope={["Trend Reports", "Suite Reports", "Exports", "Scheduled Delivery"]}
    />
  ),
});
