import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export const Route = createFileRoute("/security/secrets")({
  head: () => ({
    meta: [
      { title: "Secrets — Security Center" },
      { name: "description", content: "Secrets security operations workspace." },
      { property: "og:title", content: "Secrets — Security Center" },
      { property: "og:description", content: "Secrets security operations workspace." },
    ],
  }),
  component: () => (
    <ModulePlaceholder title="Secrets" description="Secrets security operations workspace." volume={3} scope={["Secrets"]} />
  ),
});
