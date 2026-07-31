import { createFileRoute } from "@tanstack/react-router";
import { VulnerabilitiesPage } from "@/features/security/pages/vulnerabilities-page";

export const Route = createFileRoute("/security/vulnerabilities/")({
  head: () => ({
    meta: [
      { title: "Vulnerability Explorer — Security Center" },
      { name: "description", content: "Unified register of every security finding with faceted filtering and triage." },
      { property: "og:title", content: "Vulnerability Explorer — Security Center" },
      { property: "og:description", content: "Unified register of every security finding with faceted filtering and triage." },
    ],
  }),
  component: VulnerabilitiesPage,
});
