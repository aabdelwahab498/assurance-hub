import { createFileRoute } from "@tanstack/react-router";
import { NetworkSecurityPage } from "@/features/security/pages/network-security-page";

export const Route = createFileRoute("/security/network")({
  head: () => ({
    meta: [
      { title: "Network — Security Center" },
      { name: "description", content: "Network security operations workspace." },
      { property: "og:title", content: "Network — Security Center" },
      { property: "og:description", content: "Network security operations workspace." },
    ],
  }),
  component: NetworkSecurityPage,
});
