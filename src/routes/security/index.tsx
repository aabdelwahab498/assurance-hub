import { createFileRoute } from "@tanstack/react-router";
import { SecurityDashboardPage } from "@/features/security/pages/dashboard-page";

export const Route = createFileRoute("/security/")({
  head: () => ({
    meta: [
      { title: "Security Operations Center — AI Software Assurance Platform" },
      { name: "description", content: "Live security posture, risk trends, exposure and critical findings across every project." },
      { property: "og:title", content: "Security Operations Center — AI Software Assurance Platform" },
      { property: "og:description", content: "Live security posture, risk trends, exposure and critical findings across every project." },
    ],
  }),
  component: SecurityDashboardPage,
});
