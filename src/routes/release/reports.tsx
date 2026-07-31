import { createFileRoute } from "@tanstack/react-router";
import { ReportsPage } from "@/features/release/pages/reports-page";

export const Route = createFileRoute("/release/reports")({
  head: () => ({
    meta: [
      { title: "Release Reports — AI Software Assurance Platform" },
      { name: "description", content: "Executive, technical and compliance reporting packs for the current assessment." },
      { property: "og:title", content: "Release Reports — AI Software Assurance Platform" },
      { property: "og:description", content: "Executive, technical and compliance reporting packs for the current assessment." },
    ],
  }),
  component: ReportsPage,
});
