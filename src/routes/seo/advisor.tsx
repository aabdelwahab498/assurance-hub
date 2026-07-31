import { createFileRoute } from "@tanstack/react-router";
import { AiSeoAdvisorPage } from "@/features/seo/pages/advisor-page";

export const Route = createFileRoute("/seo/advisor")({
  head: () => ({
    meta: [
      { title: "AI SEO Advisor — AI Software Assurance Platform" },
      { name: "description", content: "AI-generated titles, descriptions, headings, FAQs and structured data proposals." },
      { property: "og:title", content: "AI SEO Advisor — AI Software Assurance Platform" },
      { property: "og:description", content: "AI-generated titles, descriptions, headings, FAQs and structured data proposals." },
    ],
  }),
  component: AiSeoAdvisorPage,
});
