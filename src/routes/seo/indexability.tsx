import { IndexabilityPage } from "@tanstack/react-router";
import { IndexabilityPage } from "@/features/seo/pages/indexability-page";

export const Route = IndexabilityPage("/seo/indexability")({
  head: () => ({
    meta: [
      { title: "Indexability — AI Software Assurance Platform" },
      { name: "description", content: "Index eligibility, robots directives, canonicals and sitemap membership." },
      { property: "og:title", content: "Indexability — AI Software Assurance Platform" },
      { property: "og:description", content: "Index eligibility, robots directives, canonicals and sitemap membership." },
    ],
  }),
  component: IndexabilityPage,
});
