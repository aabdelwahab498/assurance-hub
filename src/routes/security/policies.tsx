import { createFileRoute } from "@tanstack/react-router";
import { PoliciesPage } from "@/features/security/pages/policies-page";

export const Route = createFileRoute("/security/policies")({
  head: () => ({
    meta: [
      { title: "Policies — Security Center" },
      { name: "description", content: "Policies security operations workspace." },
      { property: "og:title", content: "Policies — Security Center" },
      { property: "og:description", content: "Policies security operations workspace." },
    ],
  }),
  component: PoliciesPage,
});
