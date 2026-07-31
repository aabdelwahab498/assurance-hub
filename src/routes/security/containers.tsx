import { createFileRoute } from "@tanstack/react-router";
import { ContainersPage } from "@/features/security/pages/containers-page";

export const Route = createFileRoute("/security/containers")({
  head: () => ({
    meta: [
      { title: "Containers — Security Center" },
      { name: "description", content: "Containers security operations workspace." },
      { property: "og:title", content: "Containers — Security Center" },
      { property: "og:description", content: "Containers security operations workspace." },
    ],
  }),
  component: ContainersPage,
});
