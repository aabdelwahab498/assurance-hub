import { createFileRoute } from "@tanstack/react-router";
import { AuthenticationSecurityPage } from "@/features/security/pages/authentication-security-page";

export const Route = createFileRoute("/security/authentication")({
  head: () => ({
    meta: [
      { title: "Authentication — Security Center" },
      { name: "description", content: "Authentication security operations workspace." },
      { property: "og:title", content: "Authentication — Security Center" },
      { property: "og:description", content: "Authentication security operations workspace." },
    ],
  }),
  component: AuthenticationSecurityPage,
});
