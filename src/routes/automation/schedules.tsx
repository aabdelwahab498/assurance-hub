import { createFileRoute } from "@tanstack/react-router";
import { SchedulesPage } from "@/features/automation/pages/schedules-page";

export const Route = createFileRoute("/automation/schedules")({
  head: () => ({
    meta: [
      { title: "Schedules — AI Software Assurance Platform" },
      { name: "description", content: "Cron based and event driven execution scheduling." },
      { property: "og:title", content: "Schedules — AI Software Assurance Platform" },
      { property: "og:description", content: "Cron based and event driven execution scheduling." },
    ],
  }),
  component: SchedulesPage,
});
