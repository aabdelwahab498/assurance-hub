import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export const Route = createFileRoute("/security/network")({
  head: () => ({
    meta: [
      { title: "Network — Security Center" },
      { name: "description", content: "Network security operations workspace." },
      { property: "og:title", content: "Network — Security Center" },
      { property: "og:description", content: "Network security operations workspace." },
    ],
  }),
  component: () => (
    <ModulePlaceholder title="Network" description="Network security operations workspace." volume={3} scope={["Network"]} />
  ),
});
