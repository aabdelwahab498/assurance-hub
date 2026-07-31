import { createFileRoute } from "@tanstack/react-router";
import { FixPage } from "@/features/remediation/pages/fix-page";

export const Route = createFileRoute("/remediation/fix")({
  head: () => ({
    meta: [
      { title: "Fix Workspace · AI Remediation Center" },
      { name: "description", content: "Generate, review and decide on AI-proposed fixes for the selected finding." },
      { property: "og:title", content: "Fix Workspace · AI Remediation Center" },
      { property: "og:description", content: "Generate, review and decide on AI-proposed fixes for the selected finding." },
    ],
  }),
  component: FixPage,
});
