import { createFileRoute } from "@tanstack/react-router";
import { PoliciesPage } from "@/features/release/pages/policies-page";

export const Route = createFileRoute("/release/policies")({
  head: () => ({
    meta: [
      { title: "Release Policies — AI Software Assurance Platform" },
      { name: "description", content: "Thresholds, approval rules and certificate policies enforced by every readiness evaluation." },
      { property: "og:title", content: "Release Policies — AI Software Assurance Platform" },
      { property: "og:description", content: "Thresholds, approval rules and certificate policies enforced by every readiness evaluation." },
    ],
  }),
  component: () => <PoliciesPage title="Release Policies" description="Thresholds, approval rules and certificate policies enforced by every readiness evaluation." />,
});
