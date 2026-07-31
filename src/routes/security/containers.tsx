import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export const Route = createFileRoute("/security/containers")({
  head: () => ({
    meta: [
      { title: "Containers — Security Center" },
      { name: "description", content: "Containers security operations workspace." },
      { property: "og:title", content: "Containers — Security Center" },
      { property: "og:description", content: "Containers security operations workspace." },
    ],
  }),
  component: () => (
    <ModulePlaceholder title="Containers" description="Containers security operations workspace." volume={3} scope={["Containers"]} />
  ),
});
