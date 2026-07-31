import { createFileRoute } from "@tanstack/react-router";
import { CriteriaPage } from "@/features/release/pages/criteria-page";

export const Route = createFileRoute("/release/business")({
  head: () => ({
    meta: [
      { title: "Business Validation — AI Software Assurance Platform" },
      { name: "description", content: "Functional and business-rule acceptance checks required before release approval." },
      { property: "og:title", content: "Business Validation — AI Software Assurance Platform" },
      { property: "og:description", content: "Functional and business-rule acceptance checks required before release approval." },
    ],
  }),
  component: () => (
    <CriteriaPage family="business-validation" title="Business Validation" description="Functional and business-rule acceptance checks required before release approval." />
  ),
});
