import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { DashboardPage } from "@/features/dashboard/dashboard-page";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Executive Dashboard — AI Software Assurance Platform" },
      {
        name: "description",
        content:
          "Real-time quality, automation and security posture across every connected repository.",
      },
      { property: "og:title", content: "Executive Dashboard — AI Software Assurance Platform" },
      {
        property: "og:description",
        content: "Real-time quality, automation and security posture across all repositories.",
      },
    ],
  }),
  component: () => (
    <AppShell>
      <DashboardPage />
    </AppShell>
  ),
});
