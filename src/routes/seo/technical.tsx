import { createFileRoute } from "@tanstack/react-router";
import { TechnicalSeoPage } from "@/features/seo/pages/technical-page";

export const Route = createFileRoute("/seo/technical")({
  head: () => ({
    meta: [
      { title: "Technical SEO — AI Software Assurance Platform" },
      { name: "description", content: "Titles, canonicals, robots, sitemaps, redirects and social metadata across the crawled surface." },
      { property: "og:title", content: "Technical SEO — AI Software Assurance Platform" },
      { property: "og:description", content: "Titles, canonicals, robots, sitemaps, redirects and social metadata across the crawled surface." },
    ],
  }),
  component: TechnicalSeoPage,
});
