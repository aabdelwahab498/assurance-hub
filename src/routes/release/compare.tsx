import { createFileRoute } from "@tanstack/react-router";
import { ComparePage } from "@/features/release/pages/compare-page";

export const Route = createFileRoute("/release/compare")({
  head: () => ({
    meta: [
      { title: "Version Comparison — AI Software Assurance Platform" },
      { name: "description", content: "Dimension-by-dimension readiness delta between any two releases." },
      { property: "og:title", content: "Version Comparison — AI Software Assurance Platform" },
      { property: "og:description", content: "Dimension-by-dimension readiness delta between any two releases." },
    ],
  }),
  component: ComparePage,
});
