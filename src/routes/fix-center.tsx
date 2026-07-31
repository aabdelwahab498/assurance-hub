import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { FixCenterPage } from "@/features/ai-security/pages/fix-center-page";

export const Route = createFileRoute("/fix-center")({
  head: () => ({
    meta: [
      { title: "Fix Center — AI Software Assurance Platform" },
      { name: "description", content: "Patch management with diff review, approvals and pull request creation." },
      { property: "og:title", content: "Fix Center — AI Software Assurance Platform" },
      { property: "og:description", content: "Patch management with diff review, approvals and pull request creation." },
    ],
  }),
  component: () => (
    <AppShell>
      <FixCenterPage />
    </AppShell>
  ),
});
