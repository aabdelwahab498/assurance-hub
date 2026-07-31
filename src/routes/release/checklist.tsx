import { createFileRoute } from "@tanstack/react-router";
import { ChecklistPage } from "@/features/release/pages/checklist-page";

export const Route = createFileRoute("/release/checklist")({
  head: () => ({
    meta: [
      { title: "Deployment Checklist — AI Software Assurance Platform" },
      { name: "description", content: "Pre-deployment, deployment and post-deployment sign-off tasks before go-live." },
      { property: "og:title", content: "Deployment Checklist — AI Software Assurance Platform" },
      { property: "og:description", content: "Pre-deployment, deployment and post-deployment sign-off tasks before go-live." },
    ],
  }),
  component: ChecklistPage,
});
