import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export const Route = createFileRoute("/security/evidence")({
  head: () => ({
    meta: [
      { title: "Evidence — Security Center" },
      { name: "description", content: "Evidence security operations workspace." },
      { property: "og:title", content: "Evidence — Security Center" },
      { property: "og:description", content: "Evidence security operations workspace." },
    ],
  }),
  component: () => (
    <ModulePlaceholder title="Evidence" description="Evidence security operations workspace." volume={3} scope={["Evidence"]} />
  ),
});
