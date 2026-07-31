import { createFileRoute } from "@tanstack/react-router";
import { PatchPage } from "@/features/remediation/pages/patch-page";

export const Route = createFileRoute("/remediation/patch")({
  head: () => ({
    meta: [
      { title: "Patch Generator · AI Remediation Center" },
      { name: "description", content: "Produce a reviewable patch bundle and pull request from an accepted fix." },
      { property: "og:title", content: "Patch Generator · AI Remediation Center" },
      { property: "og:description", content: "Produce a reviewable patch bundle and pull request from an accepted fix." },
    ],
  }),
  component: PatchPage,
});
