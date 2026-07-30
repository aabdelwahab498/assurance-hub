import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export const Route = createFileRoute("/team")({
  head: () => ({
    meta: [
      { title: "Team Management — AI Software Assurance Platform" },
      { name: "description", content: "Users, roles, permissions, organizations, workspaces and audit trails." },
      { property: "og:title", content: "Team Management — AI Software Assurance Platform" },
      { property: "og:description", content: "Users, roles, permissions, organizations, workspaces and audit trails." },
    ],
  }),
  component: () => (
    <AppShell>
      <ModulePlaceholder
        title="Team Management"
        description="Users, roles, permissions, organizations, workspaces and audit trails."
        volume={5}
        scope={["Users", "Roles", "Permissions", "Organizations", "Workspaces", "Activity", "Audit Log"]}
      />
    </AppShell>
  ),
});
