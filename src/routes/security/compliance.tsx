import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export const Route = createFileRoute("/security/compliance")({
  head: () => ({
    meta: [
      { title: "Compliance — Security Center" },
      { name: "description", content: "Compliance security operations workspace." },
      { property: "og:title", content: "Compliance — Security Center" },
      { property: "og:description", content: "Compliance security operations workspace." },
    ],
  }),
  component: () => (
    <ModulePlaceholder title="Compliance" description="Compliance security operations workspace." volume={3} scope={["Compliance"]} />
  ),
});
