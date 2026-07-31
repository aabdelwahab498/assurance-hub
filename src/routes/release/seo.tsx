import { createFileRoute } from "@tanstack/react-router";
import { CriteriaPage } from "@/features/release/pages/criteria-page";

export const Route = createFileRoute("/release/seo")({
  head: () => ({
    meta: [
      { title: "SEO Readiness — AI Software Assurance Platform" },
      { name: "description", content: "Indexability, metadata, structured data and crawl health checks for the release." },
      { property: "og:title", content: "SEO Readiness — AI Software Assurance Platform" },
      { property: "og:description", content: "Indexability, metadata, structured data and crawl health checks for the release." },
    ],
  }),
  component: () => (
    <CriteriaPage family="seo" title="SEO Readiness" description="Indexability, metadata, structured data and crawl health checks for the release." />
  ),
});
