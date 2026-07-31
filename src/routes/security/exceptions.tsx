import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export const Route = createFileRoute("/security/exceptions")({
  head: () => ({
    meta: [
      { title: "Exceptions — Security Center" },
      { name: "description", content: "Exceptions security operations workspace." },
      { property: "og:title", content: "Exceptions — Security Center" },
      { property: "og:description", content: "Exceptions security operations workspace." },
    ],
  }),
  component: () => (
    <ModulePlaceholder title="Exceptions" description="Exceptions security operations workspace." volume={3} scope={["Exceptions"]} />
  ),
});
