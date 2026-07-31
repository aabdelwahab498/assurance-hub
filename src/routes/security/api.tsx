import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export const Route = createFileRoute("/security/api")({
  head: () => ({
    meta: [
      { title: "Api — Security Center" },
      { name: "description", content: "Api security operations workspace." },
      { property: "og:title", content: "Api — Security Center" },
      { property: "og:description", content: "Api security operations workspace." },
    ],
  }),
  component: () => (
    <ModulePlaceholder title="Api" description="Api security operations workspace." volume={3} scope={["Api"]} />
  ),
});
