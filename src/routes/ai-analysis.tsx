import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { AiAnalysisPage } from "@/features/ai-security/pages/ai-analysis-page";

export const Route = createFileRoute("/ai-analysis")({
  head: () => ({
    meta: [
      { title: "AI Analysis — AI Software Assurance Platform" },
      { name: "description", content: "AI reasoning over findings: root cause, exploitability and business impact." },
      { property: "og:title", content: "AI Analysis — AI Software Assurance Platform" },
      { property: "og:description", content: "AI reasoning over findings: root cause, exploitability and business impact." },
    ],
  }),
  component: () => (
    <AppShell>
      <ModulePlaceholder
        title="AI Analysis"
        description="AI reasoning over findings: root cause, exploitability and business impact."
        volume={4}
        scope={["Root Cause", "Risk Analysis", "Business Impact", "Attack Scenario", "Fix Recommendation", "AI Confidence", "False Positive Probability", "Related Issues"]}
      />
    </AppShell>
  ),
});
