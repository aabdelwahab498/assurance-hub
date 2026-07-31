import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export const Route = createFileRoute("/security/cloud")({
  head: () => ({
    meta: [
      { title: "Cloud — Security Center" },
      { name: "description", content: "Cloud security operations workspace." },
      { property: "og:title", content: "Cloud — Security Center" },
      { property: "og:description", content: "Cloud security operations workspace." },
    ],
  }),
  component: () => (
    <ModulePlaceholder title="Cloud" description="Cloud security operations workspace." volume={3} scope={["Cloud"]} />
  ),
});
