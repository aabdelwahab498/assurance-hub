import { createFileRoute } from "@tanstack/react-router";
import { SecurityReportsPage } from "@/features/security/pages/security-reports-page";

export const Route = createFileRoute("/security/reports")({
  head: () => ({
    meta: [
      { title: "Reports — Security Center" },
      { name: "description", content: "Reports security operations workspace." },
      { property: "og:title", content: "Reports — Security Center" },
      { property: "og:description", content: "Reports security operations workspace." },
    ],
  }),
  component: SecurityReportsPage,
});
