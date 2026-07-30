import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — AI Software Assurance Platform" },
      { name: "description", content: "Workspace configuration, integrations, AI providers and API keys." },
      { property: "og:title", content: "Settings — AI Software Assurance Platform" },
      { property: "og:description", content: "Workspace configuration, integrations, AI providers and API keys." },
    ],
  }),
  component: () => (
    <AppShell>
      <ModulePlaceholder
        title="Settings"
        description="Workspace configuration, integrations, AI providers and API keys."
        volume={5}
        scope={["General", "Appearance", "Notifications", "Security", "Integrations", "AI Providers", "Repository Connections", "Languages", "API Keys"]}
      />
    </AppShell>
  ),
});
