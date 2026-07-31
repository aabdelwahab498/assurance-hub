import { createFileRoute } from "@tanstack/react-router";
import { ExplanationsPage } from "@/features/remediation/pages/explanations-page";

export const Route = createFileRoute("/remediation/explanations")({
  head: () => ({
    meta: [
      { title: "AI Explanations — AI Remediation Center" },
      { name: "description", content: "Audience-tailored explanations of why a finding matters and how to fix it." },
      { property: "og:title", content: "AI Explanations — AI Remediation Center" },
      { property: "og:description", content: "Audience-tailored explanations of why a finding matters and how to fix it." },
    ],
  }),
  component: ExplanationsPage,
});
