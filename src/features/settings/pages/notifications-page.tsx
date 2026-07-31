import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { PageState } from "@/shared/components";
import { Switch } from "@/components/ui/switch";
import { Permission } from "@/shared/enums";
import { notificationSettingsService } from "@/services/platform-settings";
import type { NotificationChannel, NotificationMatrixEntry } from "@/services/platform-settings";
import { notificationMatrixQuery } from "../queries";

const channels: { id: NotificationChannel; label: string }[] = [
  { id: "email", label: "Email" },
  { id: "in-app", label: "In-app" },
  { id: "slack", label: "Slack" },
  { id: "webhook", label: "Webhook" },
];

export function NotificationsPage() {
  const query = useQuery(notificationMatrixQuery());
  const queryClient = useQueryClient();

  const toggle = useMutation({
    mutationFn: ({ event, channel, enabled }: { event: string; channel: NotificationChannel; enabled: boolean }) =>
      notificationSettingsService.toggle(event, channel, enabled),
    onMutate: async ({ event, channel, enabled }) => {
      await queryClient.cancelQueries({ queryKey: notificationMatrixQuery().queryKey });
      const previous = queryClient.getQueryData<NotificationMatrixEntry[]>(notificationMatrixQuery().queryKey);
      queryClient.setQueryData<NotificationMatrixEntry[]>(notificationMatrixQuery().queryKey, (current) =>
        current?.map((entry) =>
          entry.event === event ? { ...entry, channels: { ...entry.channels, [channel]: enabled } } : entry,
        ),
      );
      return { previous };
    },
    onError: (error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(notificationMatrixQuery().queryKey, context.previous);
      toast.error(error instanceof Error ? error.message : "Failed to update notification setting");
    },
    onSuccess: () => toast.success("Notification preference updated"),
  });

  return (
    <PageState
      isLoading={query.isLoading}
      isError={query.isError}
      error={query.error}
      onRetry={() => query.refetch()}
      isEmpty={!query.data || query.data.length === 0}
      permission={Permission.SettingsManage}
      skeleton="rows"
    >
      <div className="panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                  Event
                </th>
                {channels.map((c) => (
                  <th
                    key={c.id}
                    className="px-4 py-2.5 text-center text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground"
                  >
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {query.data?.map((entry) => (
                <tr key={entry.event} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 text-[13px] font-medium text-foreground">{entry.label}</td>
                  {channels.map((c) => (
                    <td key={c.id} className="px-4 py-3 text-center">
                      <Switch
                        checked={entry.channels[c.id]}
                        disabled={toggle.isPending}
                        aria-label={`${entry.label} — ${c.label}`}
                        onCheckedChange={(checked) =>
                          toggle.mutate({ event: entry.event, channel: c.id, enabled: checked })
                        }
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </PageState>
  );
}
