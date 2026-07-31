import { TasksPage } from "@tanstack/react-router";
import { TasksPage } from "@/features/seo/pages/tasks-page";

export const Route = TasksPage("/seo/tasks")({
  head: () => ({
    meta: [
      { title: "Optimization Tasks · SEO" },
      { name: "description", content: "Track and action SEO optimization tasks generated from audit findings." },
      { property: "og:title", content: "Optimization Tasks · SEO" },
      { property: "og:description", content: "Board and list views for SEO optimization tasks, from triage to resolution." },
    ],
  }),
  component: TasksPage,
});
