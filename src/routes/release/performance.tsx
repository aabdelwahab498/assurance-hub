import { createFileRoute } from "@tanstack/react-router";
import { PerformancePage } from "@/features/release/pages/performance-page";

export const Route = createFileRoute("/release/performance")({
  head: () => ({
    meta: [
      { title: "Performance Readiness — AI Software Assurance Platform" },
      { name: "description", content: "Core Web Vitals and performance budgets validated against release thresholds." },
      { property: "og:title", content: "Performance Readiness — AI Software Assurance Platform" },
      { property: "og:description", content: "Core Web Vitals and performance budgets validated against release thresholds." },
    ],
  }),
  component: PerformancePage,
});
