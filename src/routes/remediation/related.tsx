import { createFileRoute } from "@tanstack/react-router";
import { RelatedPage } from "@/features/remediation/pages/related-page";

export const Route = createFileRoute("/remediation/related")({
  head: () => ({
    meta: [
      { title: "Related Findings — AI Remediation Center" },
      { name: "description", content: "Clusters of similar and duplicate findings with bulk remediation actions." },
      { property: "og:title", content: "Related Findings — AI Remediation Center" },
      { property: "og:description", content: "Clusters of similar and duplicate findings with bulk remediation actions." },
    ],
  }),
  component: RelatedPage,
});
