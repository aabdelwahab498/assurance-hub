import { createFileRoute } from "@tanstack/react-router";
import { EvidencePage } from "@/features/security/pages/evidence-page";

export const Route = createFileRoute("/security/evidence")({
  head: () => ({
    meta: [
      { title: "Evidence — Security Center" },
      { name: "description", content: "Evidence security operations workspace." },
      { property: "og:title", content: "Evidence — Security Center" },
      { property: "og:description", content: "Evidence security operations workspace." },
    ],
  }),
  component: EvidencePage,
});
