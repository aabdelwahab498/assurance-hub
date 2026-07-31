import { createFileRoute } from "@tanstack/react-router";
import { ScoreBreakdownPage } from "@/features/release/pages/score-page";

export const Route = createFileRoute("/release/score")({
  head: () => ({
    meta: [
      { title: "Readiness Score Breakdown — AI Software Assurance Platform" },
      { name: "description", content: "Weighted contribution of each assurance dimension with what-if release simulation." },
      { property: "og:title", content: "Readiness Score Breakdown — AI Software Assurance Platform" },
      { property: "og:description", content: "Weighted contribution of each assurance dimension with what-if release simulation." },
    ],
  }),
  component: ScoreBreakdownPage,
});
