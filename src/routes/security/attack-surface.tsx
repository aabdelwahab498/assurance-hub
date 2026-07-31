import { createFileRoute } from "@tanstack/react-router";
import { AttackSurfacePage } from "@/features/security/pages/attack-surface-page";

export const Route = createFileRoute("/security/attack-surface")({
  head: () => ({
    meta: [
      { title: "Attack Surface — Security Center" },
      { name: "description", content: "Continuously discovered external footprint: domains, ports, services and certificates." },
      { property: "og:title", content: "Attack Surface — Security Center" },
      { property: "og:description", content: "Continuously discovered external footprint: domains, ports, services and certificates." },
    ],
  }),
  component: AttackSurfacePage,
});
