import { createFileRoute } from "@tanstack/react-router";
import { ReleaseDashboardPage } from "@/features/release/pages/dashboard-page";

export const Route = createFileRoute("/release/")({
  head: () => ({
    meta: [
      { title: "Release Readiness Center — AI Software Assurance Platform" },
      { name: "description", content: "Composite release readiness scoring, quality gates and go/no-go verdicts for every release candidate." },
      { property: "og:title", content: "Release Readiness Center — AI Software Assurance Platform" },
      { property: "og:description", content: "Composite release readiness scoring, quality gates and go/no-go verdicts for every release candidate." },
    ],
  }),
  component: ReleaseDashboardPage,
});
