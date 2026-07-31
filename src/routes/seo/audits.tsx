import { createFileRoute } from "@tanstack/react-router";
import { AuditsPage } from "@/features/seo/pages/audits-page";

export const Route = createFileRoute("/seo/audits")({
  head: () => ({
    meta: [
      { title: "SEO Audits — Digital Experience Intelligence" },
      { name: "description", content: "Run, monitor and compare full-site SEO crawls." },
      { property: "og:title", content: "SEO Audits — Digital Experience Intelligence" },
      { property: "og:description", content: "Run, monitor and compare full-site SEO crawls." },
    ],
  }),
  component: AuditsPage,
});
