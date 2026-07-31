import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Cable, CheckCircle2, Settings2, XCircle } from "lucide-react";
import { ActionButton, PageState, ToneBadge } from "@/shared/components";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Permission } from "@/shared/enums";
import { titleCase, relativeTime } from "@/shared/utils/format";
import type { TokenTone } from "@/shared/utils/mappings";
import { integrationSettingsService } from "@/services/platform-settings";
import type { Integration } from "@/services/platform-settings";
import { integrationsQuery } from "../queries";

const healthTone: Record<Integration["health"], TokenTone> = {
  healthy: "success",
  degraded: "medium",
  error: "critical",
};

export function IntegrationsPage() {
  const query = useQuery(integrationsQuery());
  const queryClient = useQueryClient();
  const [active, setActive] = useState<Integration | null>(null);

  const invalidate = (updated: Integration) => {
    queryClient.setQueryData<Integration[]>(integrationsQuery().queryKey, (current) =>
      current?.map((i) => (i.id === updated.id ? updated : i)),
    );
  };

  return (
    <PageState
      isLoading={query.isLoading}
      isError={query.isError}
      error={query.error}
      onRetry={() => query.refetch()}
      isEmpty={!query.data || query.data.length === 0}
      permission={Permission.IntegrationManage}
      skeleton="rows"
      emptyTitle="No integrations configured"
      emptyDescription="Connect a tool from your CI, SCM or messaging stack to get started."
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {query.data?.map((integration) => (
          <div key={integration.id} className="panel flex flex-col gap-3 p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 shrink-0 place-items-center rounded-md border border-border bg-muted text-muted-foreground">
                  <Cable className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">{integration.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{titleCase(integration.category)}</p>
                </div>
              </div>
              <ToneBadge tone={integration.connected ? healthTone[integration.health] : "muted"}>
                {integration.connected ? titleCase(integration.health) : "Not connected"}
              </ToneBadge>
            </div>
            <div className="space-y-1 text-xs text-muted-foreground">
              <p>Account: {integration.accountLabel ?? "—"}</p>
              <p>Last sync: {integration.lastSyncAt ? relativeTime(integration.lastSyncAt) : "Never"}</p>
              <p>Scopes: {integration.scopes.length ? integration.scopes.join(", ") : "None"}</p>
            </div>
            <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-border pt-3">
              {integration.connected ? (
                <ActionButton
                  size="sm"
                  variant="outline"
                  permission={Permission.IntegrationManage}
                  onAction={async () => invalidate(await integrationSettingsService.disconnect(integration.id))}
                  successMessage={`${integration.name} disconnected`}
                  confirm={{
                    title: `Disconnect ${integration.name}?`,
                    description: "Automations relying on this integration will stop working immediately.",
                    actionLabel: "Disconnect",
                    destructive: true,
                  }}
                >
                  <XCircle className="size-3.5" /> Disconnect
                </ActionButton>
              ) : (
                <ActionButton
                  size="sm"
                  permission={Permission.IntegrationManage}
                  onAction={async () => invalidate(await integrationSettingsService.connect(integration.id))}
                  successMessage={`${integration.name} connected`}
                >
                  <CheckCircle2 className="size-3.5" /> Connect
                </ActionButton>
              )}
              <Button size="sm" variant="ghost" onClick={() => setActive(integration)}>
                <Settings2 className="size-3.5" /> Configure
              </Button>
            </div>
          </div>
        ))}
      </div>

      <Dialog open={!!active} onOpenChange={(open) => !open && setActive(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{active?.name} configuration</DialogTitle>
            <DialogDescription>Connection details for this integration.</DialogDescription>
          </DialogHeader>
          {active && (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">Provider</p>
                  <p className="mt-1 text-foreground">{titleCase(active.provider)}</p>
                </div>
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">Category</p>
                  <p className="mt-1 text-foreground">{titleCase(active.category)}</p>
                </div>
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">Account</p>
                  <p className="mt-1 text-foreground">{active.accountLabel ?? "—"}</p>
                </div>
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">Health</p>
                  <p className="mt-1"><ToneBadge tone={healthTone[active.health]}>{titleCase(active.health)}</ToneBadge></p>
                </div>
              </div>
              <div>
                <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">Granted scopes</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {active.scopes.length ? (
                    active.scopes.map((scope) => (
                      <ToneBadge key={scope} tone="muted" className="normal-case">
                        {scope}
                      </ToneBadge>
                    ))
                  ) : (
                    <span className="text-xs text-muted-foreground">No scopes granted</span>
                  )}
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setActive(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageState>
  );
}
