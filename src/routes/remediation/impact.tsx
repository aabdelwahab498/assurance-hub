import { createFileRoute } from "@tanstack/react-router";
import { ImpactPage } from "@/features/remediation/pages/impact-page";

export const Route = createFileRoute("/remediation/impact")({
  head: () => ({
    meta: [
      { title: "Impact Analysis — AI Remediation Center" },
      { name: "description", content: "Blast radius, dependency graph and change-impact of applying a fix." },
      { property: "og:title", content: "Impact Analysis — AI Remediation Center" },
      { property: "og:description", content: "Blast radius, dependency graph and change-impact of applying a fix." },
    ],
  }),
  component: ImpactPage,
});
