import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export const Route = createFileRoute("/security/configuration")({
  head: () => ({
    meta: [
      { title: "Configuration — Security Center" },
      { name: "description", content: "Configuration security operations workspace." },
      { property: "og:title", content: "Configuration — Security Center" },
      { property: "og:description", content: "Configuration security operations workspace." },
    ],
  }),
  component: () => (
    <ModulePlaceholder title="Configuration" description="Configuration security operations workspace." volume={3} scope={["Configuration"]} />
  ),
});
