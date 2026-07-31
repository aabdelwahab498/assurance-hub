import { createFileRoute } from "@tanstack/react-router";
import { InternalLinkingPage } from "@/features/seo/pages/linking-page";

export const Route = createFileRoute("/seo/linking")({
  head: () => ({
    meta: [
      { title: "Internal Linking — AI Software Assurance Platform" },
      { name: "description", content: "Link graph depth, orphan pages and internal linking opportunities." },
      { property: "og:title", content: "Internal Linking — AI Software Assurance Platform" },
      { property: "og:description", content: "Link graph depth, orphan pages and internal linking opportunities." },
    ],
  }),
  component: InternalLinkingPage,
});
