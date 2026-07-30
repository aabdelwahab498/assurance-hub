import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export const Route = createFileRoute("/automation/schedules")({
  head: () => ({
    meta: [
      { title: "Schedules — AI Software Assurance Platform" },
      { name: "description", content: "Cron based and event driven execution scheduling." },
      { property: "og:title", content: "Schedules — AI Software Assurance Platform" },
      { property: "og:description", content: "Cron based and event driven execution scheduling." },
    ],
  }),
  component: () => (
    <ModulePlaceholder
      title="Schedules"
      description="Cron based and event driven execution scheduling."
      volume={2}
      scope={["Cron Builder", "Triggers", "Notifications", "Windows"]}
    />
  ),
});
