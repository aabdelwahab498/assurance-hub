import { createFileRoute } from "@tanstack/react-router";
import { SourcePage } from "@/features/remediation/pages/source-page";

export const Route = createFileRoute("/remediation/source")({
  head: () => ({
    meta: [
      { title: "Source Explorer — AI Remediation Center" },
      { name: "description", content: "Browse the repository tree for a finding and inspect offending lines in context." },
      { property: "og:title", content: "Source Explorer — AI Remediation Center" },
      { property: "og:description", content: "Browse the repository tree for a finding and inspect offending lines in context." },
    ],
  }),
  component: SourcePage,
});
