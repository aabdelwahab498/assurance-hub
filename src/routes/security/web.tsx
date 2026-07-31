import { createFileRoute } from "@tanstack/react-router";
import { WebSecurityPage } from "@/features/security/pages/web-security-page";

export const Route = createFileRoute("/security/web")({
  head: () => ({
    meta: [
      { title: "Web — Security Center" },
      { name: "description", content: "Web security operations workspace." },
      { property: "og:title", content: "Web — Security Center" },
      { property: "og:description", content: "Web security operations workspace." },
    ],
  }),
  component: WebSecurityPage,
});
