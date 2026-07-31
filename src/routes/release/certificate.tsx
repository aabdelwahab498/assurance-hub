import { createFileRoute } from "@tanstack/react-router";
import { CertificatePage } from "@/features/release/pages/certificate-page";

export const Route = createFileRoute("/release/certificate")({
  head: () => ({
    meta: [
      { title: "Release Certificate — AI Software Assurance Platform" },
      { name: "description", content: "Signed, auditable attestation that a build met every release readiness criterion." },
      { property: "og:title", content: "Release Certificate — AI Software Assurance Platform" },
      { property: "og:description", content: "Signed, auditable attestation that a build met every release readiness criterion." },
    ],
  }),
  component: CertificatePage,
});
