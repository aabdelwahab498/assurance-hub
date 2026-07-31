import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { QualityPage } from "@/features/quality/pages/quality-page";

export const Route = createFileRoute("/quality")({
  head: () => ({
    meta: [
      { title: "Code Quality — AI Software Assurance Platform" },
      { name: "description", content: "Maintainability, complexity and technical debt analytics across the portfolio." },
      { property: "og:title", content: "Code Quality — AI Software Assurance Platform" },
      { property: "og:description", content: "Maintainability, complexity and technical debt analytics across the portfolio." },
    ],
  }),
  component: () => (
    <AppShell>
      <QualityPage />
    </AppShell>
  ),
});
