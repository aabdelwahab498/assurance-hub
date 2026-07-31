import { createFileRoute } from "@tanstack/react-router";
import { ExplorerPage } from "@/features/remediation/pages/explorer-page";

export const Route = createFileRoute("/remediation/explorer")({
  head: () => ({
    meta: [
      { title: "Issue Explorer — AI Remediation Center" },
      { name: "description", content: "Faceted, exploration-first workspace to investigate findings with inline code, timeline and owner controls." },
      { property: "og:title", content: "Issue Explorer — AI Remediation Center" },
      { property: "og:description", content: "Faceted, exploration-first workspace to investigate findings with inline code, timeline and owner controls." },
    ],
  }),
  component: ExplorerPage,
});
