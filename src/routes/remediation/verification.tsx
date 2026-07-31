import { createFileRoute } from "@tanstack/react-router";
import { VerificationPage } from "@/features/remediation/pages/verification-page";

export const Route = createFileRoute("/remediation/verification")({
  head: () => ({
    meta: [
      { title: "Verification — AI Remediation Center" },
      { name: "description", content: "Step-by-step verification runs, coverage evidence and manual outcome overrides." },
      { property: "og:title", content: "Verification — AI Remediation Center" },
      { property: "og:description", content: "Step-by-step verification runs, coverage evidence and manual outcome overrides." },
    ],
  }),
  component: VerificationPage,
});
