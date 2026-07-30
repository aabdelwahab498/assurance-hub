import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export const Route = createFileRoute("/automation/runs/$runId")({
  head: () => ({
    meta: [
      { title: "Execution Console — AI Software Assurance Platform" },
      { name: "description", content: "Live console, step timeline, logs, screenshots and video for a single run." },
      { property: "og:title", content: "Execution Console — AI Software Assurance Platform" },
      { property: "og:description", content: "Live console, step timeline, logs, screenshots and video for a single run." },
    ],
  }),
  component: () => (
    <ModulePlaceholder
      title="Execution Console"
      description="Live console, step timeline, logs, screenshots and video for a single run."
      volume={2}
      scope={["Terminal Viewer", "Step Timeline", "Logs", "Screenshots", "Video"]}
    />
  ),
});
