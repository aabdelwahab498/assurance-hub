import { createFileRoute } from "@tanstack/react-router";
import { CompliancePage } from "@/features/security/pages/compliance-page";

export const Route = createFileRoute("/security/compliance")({
  head: () => ({
    meta: [
      { title: "Compliance — Security Center" },
      { name: "description", content: "Compliance security operations workspace." },
      { property: "og:title", content: "Compliance — Security Center" },
      { property: "og:description", content: "Compliance security operations workspace." },
    ],
  }),
  component: CompliancePage,
});
