import { createFileRoute } from "@tanstack/react-router";
import { ExecutionQueuePage } from "@/features/automation/pages/execution-queue-page";

export const Route = createFileRoute("/automation/queue")({
  head: () => ({
    meta: [
      { title: "Execution Queue — AI Software Assurance Platform" },
      { name: "description", content: "Live queue, concurrency limits and worker allocation." },
      { property: "og:title", content: "Execution Queue — AI Software Assurance Platform" },
      { property: "og:description", content: "Live queue, concurrency limits and worker allocation." },
    ],
  }),
  component: ExecutionQueuePage,
});
