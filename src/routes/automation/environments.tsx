import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export const Route = createFileRoute("/automation/environments")({
  head: () => ({
    meta: [
      { title: "Environments — AI Software Assurance Platform" },
      { name: "description", content: "Environment configuration, variables and secrets." },
      { property: "og:title", content: "Environments — AI Software Assurance Platform" },
      { property: "og:description", content: "Environment configuration, variables and secrets." },
    ],
  }),
  component: () => (
    <ModulePlaceholder
      title="Environments"
      description="Environment configuration, variables and secrets."
      volume={2}
      scope={["Variables", "Secrets", "Base URLs", "Health"]}
    />
  ),
});
