import { createFileRoute } from "@tanstack/react-router";
import { AutomationSettingsPage } from "@/features/automation/pages/settings-page";

export const Route = createFileRoute("/automation/settings")({
  head: () => ({
    meta: [
      { title: "Automation Settings — AI Software Assurance Platform" },
      { name: "description", content: "Runner defaults, retries, timeouts and notification policies." },
      { property: "og:title", content: "Automation Settings — AI Software Assurance Platform" },
      { property: "og:description", content: "Runner defaults, retries, timeouts and notification policies." },
    ],
  }),
  component: AutomationSettingsPage,
});
