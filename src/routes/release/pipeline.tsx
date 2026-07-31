import { createFileRoute } from "@tanstack/react-router";
import { PipelinePage } from "@/features/release/pages/pipeline-page";

export const Route = createFileRoute("/release/pipeline")({
  head: () => ({
    meta: [
      { title: "Release Validation Pipeline — AI Software Assurance Platform" },
      { name: "description", content: "Sequenced release validation stages with live stage logs and gate results." },
      { property: "og:title", content: "Release Validation Pipeline — AI Software Assurance Platform" },
      { property: "og:description", content: "Sequenced release validation stages with live stage logs and gate results." },
    ],
  }),
  component: PipelinePage,
});
