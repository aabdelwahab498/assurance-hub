import { createFileRoute } from "@tanstack/react-router";
import { CriteriaPage } from "@/features/release/pages/criteria-page";

export const Route = createFileRoute("/release/compliance")({
  head: () => ({
    meta: [
      { title: "Compliance Readiness — AI Software Assurance Platform" },
      { name: "description", content: "SOC 2, GDPR and regulatory control coverage evaluated for this release candidate." },
      { property: "og:title", content: "Compliance Readiness — AI Software Assurance Platform" },
      { property: "og:description", content: "SOC 2, GDPR and regulatory control coverage evaluated for this release candidate." },
    ],
  }),
  component: () => (
    <CriteriaPage family="compliance" title="Compliance Readiness" description="SOC 2, GDPR and regulatory control coverage evaluated for this release candidate." />
  ),
});
