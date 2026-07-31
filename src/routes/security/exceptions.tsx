import { createFileRoute } from "@tanstack/react-router";
import { ExceptionsPage } from "@/features/security/pages/exceptions-page";

export const Route = createFileRoute("/security/exceptions")({
  head: () => ({
    meta: [
      { title: "Exceptions — Security Center" },
      { name: "description", content: "Exceptions security operations workspace." },
      { property: "og:title", content: "Exceptions — Security Center" },
      { property: "og:description", content: "Exceptions security operations workspace." },
    ],
  }),
  component: ExceptionsPage,
});
