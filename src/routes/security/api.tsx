import { createFileRoute } from "@tanstack/react-router";
import { ApiSecurityPage } from "@/features/security/pages/api-security-page";

export const Route = createFileRoute("/security/api")({
  head: () => ({
    meta: [
      { title: "Api — Security Center" },
      { name: "description", content: "Api security operations workspace." },
      { property: "og:title", content: "Api — Security Center" },
      { property: "og:description", content: "Api security operations workspace." },
    ],
  }),
  component: ApiSecurityPage,
});
