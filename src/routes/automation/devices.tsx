import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export const Route = createFileRoute("/automation/devices")({
  head: () => ({
    meta: [
      { title: "Device Lab — AI Software Assurance Platform" },
      { name: "description", content: "Mobile device pool, OS versions and availability." },
      { property: "og:title", content: "Device Lab — AI Software Assurance Platform" },
      { property: "og:description", content: "Mobile device pool, OS versions and availability." },
    ],
  }),
  component: () => (
    <ModulePlaceholder
      title="Device Lab"
      description="Mobile device pool, OS versions and availability."
      volume={2}
      scope={["Device Pool", "OS Versions", "Availability", "Reservations"]}
    />
  ),
});
