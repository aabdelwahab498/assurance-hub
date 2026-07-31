import { createFileRoute } from "@tanstack/react-router";
import { AssessmentsPage } from "@/features/release/pages/assessments-page";

export const Route = createFileRoute("/release/assessments")({
  head: () => ({
    meta: [
      { title: "Release Assessments — AI Software Assurance Platform" },
      { name: "description", content: "Track every release candidate under evaluation with live readiness scores and blocking gates." },
      { property: "og:title", content: "Release Assessments — AI Software Assurance Platform" },
      { property: "og:description", content: "Track every release candidate under evaluation with live readiness scores and blocking gates." },
    ],
  }),
  component: AssessmentsPage,
});
