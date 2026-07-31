import { createFileRoute } from "@tanstack/react-router";
import { SchemaCenterPage } from "@/features/seo/pages/schema-page";

export const Route = createFileRoute("/seo/schema")({
  head: () => ({
    meta: [
      { title: "Schema Center — AI Software Assurance Platform" },
      { name: "description", content: "Structured data detection, validation, coverage and generation." },
      { property: "og:title", content: "Schema Center — AI Software Assurance Platform" },
      { property: "og:description", content: "Structured data detection, validation, coverage and generation." },
    ],
  }),
  component: SchemaCenterPage,
});
