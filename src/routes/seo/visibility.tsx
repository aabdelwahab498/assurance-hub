import { createFileRoute } from "@tanstack/react-router";
import { SearchVisibilityPage } from "@/features/seo/pages/visibility-page";

export const Route = createFileRoute("/seo/visibility")({
  head: () => ({
    meta: [
      { title: "Search Visibility — AI Software Assurance Platform" },
      { name: "description", content: "Consolidated indexability, crawl, redirect and canonical health." },
      { property: "og:title", content: "Search Visibility — AI Software Assurance Platform" },
      { property: "og:description", content: "Consolidated indexability, crawl, redirect and canonical health." },
    ],
  }),
  component: SearchVisibilityPage,
});
