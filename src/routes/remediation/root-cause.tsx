import { createFileRoute } from "@tanstack/react-router";
import { RootCausePage } from "@/features/remediation/pages/root-cause-page";

export const Route = createFileRoute("/remediation/root-cause")({
  head: () => ({
    meta: [
      { title: "Root Cause Analysis — AI Remediation Center" },
      { name: "description", content: "Causal tree, contributing factors and prevention guidance for the selected finding." },
      { property: "og:title", content: "Root Cause Analysis — AI Remediation Center" },
      { property: "og:description", content: "Causal tree, contributing factors and prevention guidance for the selected finding." },
    ],
  }),
  component: RootCausePage,
});
