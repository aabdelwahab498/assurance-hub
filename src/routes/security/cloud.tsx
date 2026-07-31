import { createFileRoute } from "@tanstack/react-router";
import { CloudPage } from "@/features/security/pages/cloud-page";

export const Route = createFileRoute("/security/cloud")({
  head: () => ({
    meta: [
      { title: "Cloud — Security Center" },
      { name: "description", content: "Cloud security operations workspace." },
      { property: "og:title", content: "Cloud — Security Center" },
      { property: "og:description", content: "Cloud security operations workspace." },
    ],
  }),
  component: CloudPage,
});
