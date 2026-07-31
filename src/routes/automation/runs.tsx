import { createFileRoute } from "@tanstack/react-router";
import { TestRunsPage } from "@/features/automation/pages/runs-page";

export const Route = createFileRoute("/automation/runs")({
  head: () => ({
    meta: [
      { title: "Test Runs — AI Software Assurance Platform" },
      { name: "description", content: "Execution history with results, durations, flakiness and artifacts." },
      { property: "og:title", content: "Test Runs — AI Software Assurance Platform" },
      { property: "og:description", content: "Execution history with results, durations, flakiness and artifacts." },
    ],
  }),
  component: TestRunsPage,
});
