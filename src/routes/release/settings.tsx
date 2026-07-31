import { createFileRoute } from "@tanstack/react-router";
import { PoliciesPage } from "@/features/release/pages/policies-page";

export const Route = createFileRoute("/release/settings")({
  head: () => ({
    meta: [
      { title: "Release Settings — AI Software Assurance Platform" },
      { name: "description", content: "Configure release gating thresholds, approval chains and certificate issuance rules." },
      { property: "og:title", content: "Release Settings — AI Software Assurance Platform" },
      { property: "og:description", content: "Configure release gating thresholds, approval chains and certificate issuance rules." },
    ],
  }),
  component: () => <PoliciesPage title="Release Settings" description="Configure release gating thresholds, approval chains and certificate issuance rules." />,
});
