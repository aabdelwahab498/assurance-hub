import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export const Route = createFileRoute("/security/authentication")({
  head: () => ({
    meta: [
      { title: "Authentication — Security Center" },
      { name: "description", content: "Authentication security operations workspace." },
      { property: "og:title", content: "Authentication — Security Center" },
      { property: "og:description", content: "Authentication security operations workspace." },
    ],
  }),
  component: () => (
    <ModulePlaceholder title="Authentication" description="Authentication security operations workspace." volume={3} scope={["Authentication"]} />
  ),
});
