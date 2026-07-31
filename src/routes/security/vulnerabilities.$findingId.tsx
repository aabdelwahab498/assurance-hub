import { createFileRoute } from "@tanstack/react-router";
import { VulnerabilityDetailPage } from "@/features/security/pages/vulnerability-detail-page";

export const Route = createFileRoute("/security/vulnerabilities/$findingId")({
  head: () => ({
    meta: [
      { title: "Finding Detail — Security Center" },
      { name: "description", content: "Evidence, attack path, impact analysis and remediation guidance for a single finding." },
      { property: "og:title", content: "Finding Detail — Security Center" },
      { property: "og:description", content: "Evidence, attack path, impact analysis and remediation guidance for a single finding." },
    ],
  }),
  component: VulnerabilityDetail,
});

function VulnerabilityDetail() {
  const { findingId } = Route.useParams();
  return <VulnerabilityDetailPage findingId={findingId} />;
}
