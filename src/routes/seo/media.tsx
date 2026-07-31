import { createFileRoute } from "@tanstack/react-router";
import { MediaPage } from "@/features/seo/pages/media-page";

export const Route = createFileRoute("/seo/media")({
  head: () => ({
    meta: [
      { title: "Media Optimization — AI Software Assurance Platform" },
      { name: "description", content: "Image, video and font optimization with modern formats and lazy loading." },
      { property: "og:title", content: "Media Optimization — AI Software Assurance Platform" },
      { property: "og:description", content: "Image, video and font optimization with modern formats and lazy loading." },
    ],
  }),
  component: MediaPage,
});
