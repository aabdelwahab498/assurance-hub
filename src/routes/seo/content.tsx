import { createFileRoute } from "@tanstack/react-router";
import { ContentIntelligencePage } from "@/features/seo/pages/content-page";

export const Route = createFileRoute("/seo/content")({
  head: () => ({
    meta: [
      { title: "Content Intelligence — AI Software Assurance Platform" },
      { name: "description", content: "Heading structure, readability, duplication, freshness and semantic coverage analysis." },
      { property: "og:title", content: "Content Intelligence — AI Software Assurance Platform" },
      { property: "og:description", content: "Heading structure, readability, duplication, freshness and semantic coverage analysis." },
    ],
  }),
  component: ContentIntelligencePage,
});
