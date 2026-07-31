import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export const Route = createFileRoute("/security/remediation")({
  head: () => ({
    meta: [
      { title: "Remediation — Security Center" },
      { name: "description", content: "Remediation security operations workspace." },
      { property: "og:title", content: "Remediation — Security Center" },
      { property: "og:description", content: "Remediation security operations workspace." },
    ],
  }),
  component: () => (
    <ModulePlaceholder title="Remediation" description="Remediation security operations workspace." volume={3} scope={["Remediation"]} />
  ),
});
