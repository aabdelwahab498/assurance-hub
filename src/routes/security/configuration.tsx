import { createFileRoute } from "@tanstack/react-router";
import { ConfigurationPage } from "@/features/security/pages/configuration-page";

export const Route = createFileRoute("/security/configuration")({
  head: () => ({
    meta: [
      { title: "Configuration — Security Center" },
      { name: "description", content: "Configuration security operations workspace." },
      { property: "og:title", content: "Configuration — Security Center" },
      { property: "og:description", content: "Configuration security operations workspace." },
    ],
  }),
  component: ConfigurationPage,
});
