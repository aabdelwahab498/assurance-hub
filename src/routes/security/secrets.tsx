import { createFileRoute } from "@tanstack/react-router";
import { SecretsPage } from "@/features/security/pages/secrets-page";

export const Route = createFileRoute("/security/secrets")({
  head: () => ({
    meta: [
      { title: "Secrets — Security Center" },
      { name: "description", content: "Secrets security operations workspace." },
      { property: "og:title", content: "Secrets — Security Center" },
      { property: "og:description", content: "Secrets security operations workspace." },
    ],
  }),
  component: SecretsPage,
});
