import { createFileRoute } from "@tanstack/react-router";
import { OverviewPage } from "@/features/remediation/pages/overview-page";

export const Route = createFileRoute("/remediation/")({
  head: () => ({
    meta: [
      { title: "AI Remediation Center — Overview" },
      { name: "description", content: "Executive overview of AI-detected findings, fix velocity and verification health." },
      { property: "og:title", content: "AI Remediation Center — Overview" },
      { property: "og:description", content: "Executive overview of AI-detected findings, fix velocity and verification health." },
    ],
  }),
  component: OverviewPage,
});
