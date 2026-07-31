import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export const Route = createFileRoute("/security/dependencies")({
  head: () => ({
    meta: [
      { title: "Dependencies — Security Center" },
      { name: "description", content: "Dependencies security operations workspace." },
      { property: "og:title", content: "Dependencies — Security Center" },
      { property: "og:description", content: "Dependencies security operations workspace." },
    ],
  }),
  component: () => (
    <ModulePlaceholder title="Dependencies" description="Dependencies security operations workspace." volume={3} scope={["Dependencies"]} />
  ),
});
