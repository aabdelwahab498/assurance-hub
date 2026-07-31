import { createFileRoute } from "@tanstack/react-router";
import { AuthorizationSecurityPage } from "@/features/security/pages/authorization-security-page";

export const Route = createFileRoute("/security/authorization")({
  head: () => ({
    meta: [
      { title: "Authorization — Security Center" },
      { name: "description", content: "Authorization security operations workspace." },
      { property: "og:title", content: "Authorization — Security Center" },
      { property: "og:description", content: "Authorization security operations workspace." },
    ],
  }),
  component: AuthorizationSecurityPage,
});
