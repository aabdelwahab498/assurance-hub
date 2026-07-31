import { createFileRoute } from "@tanstack/react-router";
import { AssetInventoryPage } from "@/features/security/pages/assets-page";

export const Route = createFileRoute("/security/assets")({
  head: () => ({
    meta: [
      { title: "Asset Inventory — Security Center" },
      { name: "description", content: "Audit every application, API, cloud and container asset under security coverage." },
      { property: "og:title", content: "Asset Inventory — Security Center" },
      { property: "og:description", content: "Audit every application, API, cloud and container asset under security coverage." },
    ],
  }),
  component: AssetInventoryPage,
});
