import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export const Route = createFileRoute("/security/policies")({
  head: () => ({
    meta: [
      { title: "Policies — Security Center" },
      { name: "description", content: "Policies security operations workspace." },
      { property: "og:title", content: "Policies — Security Center" },
      { property: "og:description", content: "Policies security operations workspace." },
    ],
  }),
  component: () => (
    <ModulePlaceholder title="Policies" description="Policies security operations workspace." volume={3} scope={["Policies"]} />
  ),
});
