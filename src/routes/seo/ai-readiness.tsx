import { createFileRoute } from "@tanstack/react-router";
import { AiSearchReadinessPage } from "@/features/seo/pages/ai-readiness-page";

export const Route = createFileRoute("/seo/ai-readiness")({
  head: () => ({
    meta: [
      { title: "AI Search Readiness — AI Software Assurance Platform" },
      { name: "description", content: "Structural readiness indicators for AI-assisted discovery." },
      { property: "og:title", content: "AI Search Readiness — AI Software Assurance Platform" },
      { property: "og:description", content: "Structural readiness indicators for AI-assisted discovery." },
    ],
  }),
  component: AiSearchReadinessPage,
});
