import { createFileRoute } from "@tanstack/react-router";
import { MediaPage } from "@/features/seo/pages/media-page";

export const Route = createFileRoute("/seo/media")({
  head: () => ({
    meta: [
      { title: "Media Optimization · SEO Intelligence" },
      { name: "description", content: "Image, video and font optimization opportunities across the crawl." },
      { property: "og:title", content: "Media Optimization · SEO Intelligence" },
      { property: "og:description", content: "Image, video and font optimization opportunities across the crawl." },
    ],
  }),
  component: MediaPage,
});
