import { createFileRoute } from "@tanstack/react-router";
import { AutomationDashboardPage } from "@/features/automation/pages/dashboard-page";

export const Route = createFileRoute("/automation/")({
  head: () => ({
    meta: [
      { title: "Automation Overview — AI Software Assurance Platform" },
      { name: "description", content: "Live automation health, execution trends, queue status and environment readiness." },
      { property: "og:title", content: "Automation Overview — AI Software Assurance Platform" },
      { property: "og:description", content: "Live automation health, execution trends, queue status and environment readiness." },
    ],
  }),
  component: AutomationDashboardPage,
});
