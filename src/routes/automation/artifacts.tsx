import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export const Route = createFileRoute("/automation/artifacts")({
  head: () => ({
    meta: [
      { title: "Artifacts — AI Software Assurance Platform" },
      { name: "description", content: "Screenshots, videos, traces, HAR files and reports storage." },
      { property: "og:title", content: "Artifacts — AI Software Assurance Platform" },
      { property: "og:description", content: "Screenshots, videos, traces, HAR files and reports storage." },
    ],
  }),
  component: () => (
    <ModulePlaceholder
      title="Artifacts"
      description="Screenshots, videos, traces, HAR files and reports storage."
      volume={2}
      scope={["Screenshots", "Videos", "Traces", "HAR", "Retention"]}
    />
  ),
});
