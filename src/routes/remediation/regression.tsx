import { createFileRoute } from "@tanstack/react-router";
import { RegressionPage } from "@/features/remediation/pages/regression-page";

export const Route = createFileRoute("/remediation/regression")({
  head: () => ({
    meta: [
      { title: "Regression Check — AI Remediation Center" },
      { name: "description", content: "Regression risk, impacted suites, protected behaviours and recommended tests." },
      { property: "og:title", content: "Regression Check — AI Remediation Center" },
      { property: "og:description", content: "Regression risk, impacted suites, protected behaviours and recommended tests." },
    ],
  }),
  component: RegressionPage,
});
