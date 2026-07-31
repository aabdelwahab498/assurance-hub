import { createFileRoute } from "@tanstack/react-router";
import { CompetitorAnalysisPage } from "@/features/seo/pages/competitors-page";

export const Route = createFileRoute("/seo/competitors")({
  head: () => ({
    meta: [
      { title: "Competitor Analysis — AI Software Assurance Platform" },
      { name: "description", content: "Benchmark SEO, performance, accessibility and schema against tracked competitors." },
      { property: "og:title", content: "Competitor Analysis — AI Software Assurance Platform" },
      { property: "og:description", content: "Benchmark SEO, performance, accessibility and schema against tracked competitors." },
    ],
  }),
  component: CompetitorAnalysisPage,
});
