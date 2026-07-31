import { createFileRoute } from "@tanstack/react-router";
import { DiffPage } from "@/features/remediation/pages/diff-page";

export const Route = createFileRoute("/remediation/diff")({
  head: () => ({
    meta: [
      { title: "Diff Viewer — AI Remediation Center" },
      { name: "description", content: "Compare proposed fix options and accept or reject changes for the selected finding." },
      { property: "og:title", content: "Diff Viewer — AI Remediation Center" },
      { property: "og:description", content: "Compare proposed fix options and accept or reject changes for the selected finding." },
    ],
  }),
  component: DiffPage,
});
