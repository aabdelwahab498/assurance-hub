import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { SettingsModule } from "@/features/settings/pages/settings-module";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — AI Software Assurance Platform" },
      { name: "description", content: "Workspace configuration, access control, control plane and governance." },
      { property: "og:title", content: "Settings — AI Software Assurance Platform" },
      { property: "og:description", content: "Workspace configuration, access control, control plane and governance." },
    ],
  }),
  component: () => (
    <AppShell>
      <SettingsModule />
    </AppShell>
  ),
});
