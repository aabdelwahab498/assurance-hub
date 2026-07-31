import { createFileRoute } from "@tanstack/react-router";
import { RunDetailPage } from "@/features/automation/pages/run-detail-page";

export const Route = createFileRoute("/automation/runs/$runId")({
  head: () => ({
    meta: [
      { title: "Execution Console — AI Software Assurance Platform" },
      { name: "description", content: "Live console, step timeline, logs, screenshots and video for a single run." },
      { property: "og:title", content: "Execution Console — AI Software Assurance Platform" },
      { property: "og:description", content: "Live console, step timeline, logs, screenshots and video for a single run." },
    ],
  }),
  component: () => {
    const { runId } = Route.useParams();
    return <RunDetailPage runId={runId} />;
  },
});
