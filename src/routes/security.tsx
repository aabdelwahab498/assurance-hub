import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export const Route = createFileRoute("/security")({
  head: () => ({
    meta: [
      { title: "Security Center — AI Software Assurance Platform" },
      { name: "description", content: "Security operations across web, API, cloud, container, dependency and infrastructure surfaces." },
      { property: "og:title", content: "Security Center — AI Software Assurance Platform" },
      { property: "og:description", content: "Security operations across web, API, cloud, container, dependency and infrastructure surfaces." },
    ],
  }),
  component: () => (
    <AppShell>
      <ModulePlaceholder
        title="Security Center"
        description="Security operations across web, API, cloud, container, dependency and infrastructure surfaces."
        volume={3}
        scope={["Web Security", "API Security", "Cloud Security", "Container Security", "Dependency Security", "Infrastructure Security", "Secrets Detection", "Configuration Review", "Vulnerability Explorer"]}
      />
    </AppShell>
  ),
});
