import { createFileRoute } from "@tanstack/react-router";
import { ScansPage } from "@/features/security/pages/scans-page";

export const Route = createFileRoute("/security/scans")({
  head: () => ({
    meta: [
      { title: "Security Scans — Security Center" },
      { name: "description", content: "Configure, launch and monitor assessment runs across every security engine." },
      { property: "og:title", content: "Security Scans — Security Center" },
      { property: "og:description", content: "Configure, launch and monitor assessment runs across every security engine." },
    ],
  }),
  component: ScansPage,
});
