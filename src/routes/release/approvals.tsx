import { createFileRoute } from "@tanstack/react-router";
import { ApprovalsPage } from "@/features/release/pages/approvals-page";

export const Route = createFileRoute("/release/approvals")({
  head: () => ({
    meta: [
      { title: "Release Approvals — AI Software Assurance Platform" },
      { name: "description", content: "Multi-role sign-off chain with digital signatures and a full decision audit trail." },
      { property: "og:title", content: "Release Approvals — AI Software Assurance Platform" },
      { property: "og:description", content: "Multi-role sign-off chain with digital signatures and a full decision audit trail." },
    ],
  }),
  component: ApprovalsPage,
});
