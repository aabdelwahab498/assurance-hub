import { createFileRoute } from "@tanstack/react-router";
import { EvidencePage } from "@/features/release/pages/evidence-page";

export const Route = createFileRoute("/release/evidence")({
  head: () => ({
    meta: [
      { title: "Release Evidence — AI Software Assurance Platform" },
      { name: "description", content: "Hash-verified artifacts backing every readiness claim in the release certificate." },
      { property: "og:title", content: "Release Evidence — AI Software Assurance Platform" },
      { property: "og:description", content: "Hash-verified artifacts backing every readiness claim in the release certificate." },
    ],
  }),
  component: EvidencePage,
});
