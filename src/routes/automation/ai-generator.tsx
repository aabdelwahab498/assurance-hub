import { createFileRoute } from "@tanstack/react-router";
import { AiGeneratorPage } from "@/features/automation/pages/ai-generator-page";

export const Route = createFileRoute("/automation/ai-generator")({
  head: () => ({
    meta: [
      { title: "AI Test Generator — AI Software Assurance Platform" },
      { name: "description", content: "Generate test cases from requirements, URLs, or API specifications." },
      { property: "og:title", content: "AI Test Generator — AI Software Assurance Platform" },
      { property: "og:description", content: "Generate test cases from requirements, URLs, or API specifications." },
    ],
  }),
  component: AiGeneratorPage,
});
