import { createFileRoute } from "@tanstack/react-router";
import { AuditsPage } from "@/features/seo/pages/audits-page";

export const Route = createFileRoute("/seo/audits")({
  head: () => ({
    meta: [
      { title: "SEO Audits — AI Software Assurance Platform" },
      { name: "description", content: "Create, run and compare full-site SEO audits with live crawl telemetry." },
      { property: "og:title", content: "SEO Audits — AI Software Assurance Platform" },
      { property: "og:description", content: "Create, run and compare full-site SEO audits with live crawl telemetry." },
    ],
  }),
  component: AuditsPage,
});
