import { createFileRoute } from "@tanstack/react-router";
import { ReportsPage } from "@/features/automation/pages/reports-page";

export const Route = createFileRoute("/automation/reports")({
  head: () => ({
    meta: [
      { title: "Automation Reports — AI Software Assurance Platform" },
      { name: "description", content: "Execution reports, trends and exportable summaries." },
      { property: "og:title", content: "Automation Reports — AI Software Assurance Platform" },
      { property: "og:description", content: "Execution reports, trends and exportable summaries." },
    ],
  }),
  component: ReportsPage,
});
