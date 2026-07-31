import { createFileRoute } from "@tanstack/react-router";
import { ArtifactsPage } from "@/features/automation/pages/artifacts-page";

export const Route = createFileRoute("/automation/artifacts")({
  head: () => ({
    meta: [
      { title: "Artifacts — AI Software Assurance Platform" },
      { name: "description", content: "Screenshots, videos, traces, HAR files and reports storage." },
      { property: "og:title", content: "Artifacts — AI Software Assurance Platform" },
      { property: "og:description", content: "Screenshots, videos, traces, HAR files and reports storage." },
    ],
  }),
  component: ArtifactsPage,
});
