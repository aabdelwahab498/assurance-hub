import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export const Route = createFileRoute("/security/reports")({
  head: () => ({
    meta: [
      { title: "Reports — Security Center" },
      { name: "description", content: "Reports security operations workspace." },
      { property: "og:title", content: "Reports — Security Center" },
      { property: "og:description", content: "Reports security operations workspace." },
    ],
  }),
  component: () => (
    <ModulePlaceholder title="Reports" description="Reports security operations workspace." volume={3} scope={["Reports"]} />
  ),
});
