import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export const Route = createFileRoute("/security/web")({
  head: () => ({
    meta: [
      { title: "Web — Security Center" },
      { name: "description", content: "Web security operations workspace." },
      { property: "og:title", content: "Web — Security Center" },
      { property: "og:description", content: "Web security operations workspace." },
    ],
  }),
  component: () => (
    <ModulePlaceholder title="Web" description="Web security operations workspace." volume={3} scope={["Web"]} />
  ),
});
