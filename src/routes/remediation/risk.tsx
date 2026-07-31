import { createFileRoute } from "@tanstack/react-router";
import { RiskPage } from "@/features/remediation/pages/risk-page";

export const Route = createFileRoute("/remediation/risk")({
  head: () => ({
    meta: [
      { title: "Risk Analysis — AI Remediation Center" },
      { name: "description", content: "Likelihood/impact scoring per finding and a portfolio-wide risk matrix." },
      { property: "og:title", content: "Risk Analysis — AI Remediation Center" },
      { property: "og:description", content: "Likelihood/impact scoring per finding and a portfolio-wide risk matrix." },
    ],
  }),
  component: RiskPage,
});
