import { createFileRoute } from "@tanstack/react-router";
import { RemediationPage } from "@/features/security/pages/remediation-page";

export const Route = createFileRoute("/security/remediation")({
  head: () => ({
    meta: [
      { title: "Remediation — Security Center" },
      { name: "description", content: "Remediation security operations workspace." },
      { property: "og:title", content: "Remediation — Security Center" },
      { property: "og:description", content: "Remediation security operations workspace." },
    ],
  }),
  component: RemediationPage,
});
