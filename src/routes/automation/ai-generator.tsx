import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export const Route = createFileRoute("/automation/ai-generator")({
  head: () => ({
    meta: [
      { title: "AI Test Generator — AI Software Assurance Platform" },
      { name: "description", content: "Generate test cases from requirements, URLs, or API specifications." },
      { property: "og:title", content: "AI Test Generator — AI Software Assurance Platform" },
      { property: "og:description", content: "Generate test cases from requirements, URLs, or API specifications." },
    ],
  }),
  component: () => (
    <ModulePlaceholder
      title="AI Test Generator"
      description="Generate test cases from requirements, URLs, or API specifications."
      volume={2}
      scope={["Requirement Input", "Spec Import", "Generated Steps", "Review & Accept"]}
    />
  ),
});
