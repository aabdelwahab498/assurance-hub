import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export const Route = createFileRoute("/automation/cases/$caseId")({
  head: () => ({
    meta: [
      { title: "Test Case Builder — AI Software Assurance Platform" },
      { name: "description", content: "Step-by-step test authoring with drag & drop, assertions, data binding and preview." },
      { property: "og:title", content: "Test Case Builder — AI Software Assurance Platform" },
      { property: "og:description", content: "Step-by-step test authoring with drag & drop, assertions, data binding and preview." },
    ],
  }),
  component: () => (
    <ModulePlaceholder
      title="Test Case Builder"
      description="Step-by-step test authoring with drag & drop, assertions, data binding and preview."
      volume={2}
      scope={["Step Builder", "Assertions", "Data Binding", "Selectors", "Preview Runner"]}
    />
  ),
});
