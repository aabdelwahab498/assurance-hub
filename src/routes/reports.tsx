import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { ReportsPage } from "@/features/reports/pages/reports-page";

export const Route = createFileRoute("/reports")({
  head: () => ({
    meta: [
      { title: "Reports — AI Software Assurance Platform" },
      { name: "description", content: "Executive, developer, security and compliance reporting with export pipelines." },
      { property: "og:title", content: "Reports — AI Software Assurance Platform" },
      { property: "og:description", content: "Executive, developer, security and compliance reporting with export pipelines." },
    ],
  }),
  component: () => (
    <AppShell>
      <ReportsPage />
    </AppShell>
  ),
});
