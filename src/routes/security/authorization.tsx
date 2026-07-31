import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export const Route = createFileRoute("/security/authorization")({
  head: () => ({
    meta: [
      { title: "Authorization — Security Center" },
      { name: "description", content: "Authorization security operations workspace." },
      { property: "og:title", content: "Authorization — Security Center" },
      { property: "og:description", content: "Authorization security operations workspace." },
    ],
  }),
  component: () => (
    <ModulePlaceholder title="Authorization" description="Authorization security operations workspace." volume={3} scope={["Authorization"]} />
  ),
});
