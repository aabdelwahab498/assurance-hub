import { createFileRoute } from "@tanstack/react-router";
import { DeviceLabPage } from "@/features/automation/pages/devices-page";

export const Route = createFileRoute("/automation/devices")({
  head: () => ({
    meta: [
      { title: "Device Lab — AI Software Assurance Platform" },
      { name: "description", content: "Mobile device pool, OS versions and availability." },
      { property: "og:title", content: "Device Lab — AI Software Assurance Platform" },
      { property: "og:description", content: "Mobile device pool, OS versions and availability." },
    ],
  }),
  component: DeviceLabPage,
});
