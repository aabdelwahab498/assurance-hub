import { createFileRoute } from "@tanstack/react-router";
import { RoadmapPage } from "@/features/remediation/pages/roadmap-page";

export const Route = createFileRoute("/remediation/roadmap")({
  head: () => ({
    meta: [
      { title: "AI Roadmap · AI Remediation Center" },
      { name: "description", content: "Priority-ordered remediation phases sequenced by risk, effort and dependencies." },
      { property: "og:title", content: "AI Roadmap · AI Remediation Center" },
      { property: "og:description", content: "Priority-ordered remediation phases sequenced by risk, effort and dependencies." },
    ],
  }),
  component: RoadmapPage,
});
