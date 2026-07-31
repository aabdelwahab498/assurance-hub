import { createFileRoute } from "@tanstack/react-router";
import { FindingsPage } from "@/features/remediation/pages/findings-page";

export const Route = createFileRoute("/remediation/findings")({
  head: () => ({
    meta: [
      { title: "Unified Findings — AI Remediation Center" },
      { name: "description", content: "Browse, filter, bulk-triage and export every AI-detected finding across modules." },
      { property: "og:title", content: "Unified Findings — AI Remediation Center" },
      { property: "og:description", content: "Browse, filter, bulk-triage and export every AI-detected finding across modules." },
    ],
  }),
  component: FindingsPage,
});
