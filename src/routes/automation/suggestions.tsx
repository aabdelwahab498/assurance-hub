import { createFileRoute } from "@tanstack/react-router";
import { SuggestionsPage } from "@/features/automation/pages/suggestions-page";

export const Route = createFileRoute("/automation/suggestions")({
  head: () => ({
    meta: [
      { title: "AI Suggestions — AI Software Assurance Platform" },
      { name: "description", content: "Coverage gaps, flaky test remediation and selector healing proposals." },
      { property: "og:title", content: "AI Suggestions — AI Software Assurance Platform" },
      { property: "og:description", content: "Coverage gaps, flaky test remediation and selector healing proposals." },
    ],
  }),
  component: SuggestionsPage,
});
