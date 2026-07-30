import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export const Route = createFileRoute("/automation/runs")({
  head: () => ({
    meta: [
      { title: "Test Runs — AI Software Assurance Platform" },
      { name: "description", content: "Execution history with results, durations, flakiness and artifacts." },
      { property: "og:title", content: "Test Runs — AI Software Assurance Platform" },
      { property: "og:description", content: "Execution history with results, durations, flakiness and artifacts." },
    ],
  }),
  component: () => (
    <ModulePlaceholder
      title="Test Runs"
      description="Execution history with results, durations, flakiness and artifacts."
      volume={2}
      scope={["Execution History", "Result Filters", "Flaky Detection", "Artifacts"]}
    />
  ),
});
