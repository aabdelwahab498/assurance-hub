import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { TeamModule } from "@/features/team/pages/team-module";

export const Route = createFileRoute("/team")({
  head: () => ({
    meta: [
      { title: "Team Management — AI Software Assurance Platform" },
      { name: "description", content: "Manage members, teams, invitations, role permissions and activity across your organization." },
      { property: "og:title", content: "Team Management — AI Software Assurance Platform" },
      { property: "og:description", content: "Manage members, teams, invitations, role permissions and activity across your organization." },
    ],
  }),
  component: () => (
    <AppShell>
      <TeamModule />
    </AppShell>
  ),
});
