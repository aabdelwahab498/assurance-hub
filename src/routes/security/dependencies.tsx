import { createFileRoute } from "@tanstack/react-router";
import { DependenciesPage } from "@/features/security/pages/dependencies-page";

export const Route = createFileRoute("/security/dependencies")({
  head: () => ({
    meta: [
      { title: "Dependencies — Security Center" },
      { name: "description", content: "Dependencies security operations workspace." },
      { property: "og:title", content: "Dependencies — Security Center" },
      { property: "og:description", content: "Dependencies security operations workspace." },
    ],
  }),
  component: DependenciesPage,
});
