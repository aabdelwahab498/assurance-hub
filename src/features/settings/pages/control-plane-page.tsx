import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Ban, CheckCircle2 } from "lucide-react";
import { DataGrid, MetricCard, PageState, ToneBadge, type DataGridColumn } from "@/shared/components";
import { ActionButton } from "@/shared/components";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
import { useEntityTable } from "@/shared/hooks";
import { Permission } from "@/shared/enums";
import { formatDate, formatNumber, titleCase } from "@/shared/utils/format";
import type { TokenTone } from "@/shared/utils/mappings";
import {
  featureFlagService,
  subscriptionService,
  tenantService,
  usageQuotaService,
} from "@/services/platform-settings";
import type { PlanTier, Tenant, UsageQuota } from "@/services/platform-settings";
import { featureFlagsQuery, subscriptionQuery, usageQuotasQuery } from "../queries";

const planTiers: PlanTier[] = ["trial", "team", "business", "enterprise"];

const tenantStatusTone: Record<Tenant["status"], TokenTone> = {
  active: "success",
  suspended: "critical",
  provisioning: "medium",
};

function QuotaRow({ quota }: { quota: UsageQuota }) {
  const queryClient = useQueryClient();
  const [limit, setLimit] = useState(quota.limit);
  const percent = Math.min(100, Math.round((quota.used / quota.limit) * 100));

  const update = useMutation({
    mutationFn: () => usageQuotaService.updateLimit(quota.id, limit),
    onSuccess: (updated) => {
      queryClient.setQueryData<UsageQuota[]>(usageQuotasQuery().queryKey, (current) =>
        current?.map((q) => (q.id === updated.id ? updated : q)),
      );
      toast.success(`${updated.label} limit updated`);
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Failed to update quota"),
  });

  return (
    <div className="space-y-2 border-b border-border py-3 last:border-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-foreground">{quota.label}</p>
        <p className="text-xs text-muted-foreground">
          {formatNumber(quota.used)} / {formatNumber(quota.limit)} {quota.unit}
        </p>
      </div>
      <Progress value={percent} className="h-1.5" />
      <div className="flex items-center gap-2">
        <Input
          type="number"
          className="h-8 w-32"
          value={limit}
          onChange={(e) => setLimit(Number(e.target.value))}
        />
        <Button
          size="sm"
          variant="outline"
          disabled={limit === quota.limit || update.isPending}
          onClick={() => update.mutate()}
        >
          Update limit
        </Button>
      </div>
    </div>
  );
}

function FeatureFlagRow({ flag }: { flag: import("@/services/platform-settings").FeatureFlagSetting }) {
  const queryClient = useQueryClient();
  const [rollout, setRollout] = useState(flag.rolloutPercent);

  const toggle = useMutation({
    mutationFn: (enabled: boolean) => featureFlagService.toggle(flag.id, enabled),
    onSuccess: (updated) => {
      queryClient.setQueryData(featureFlagsQuery().queryKey, (current: typeof flag[] | undefined) =>
        current?.map((f) => (f.id === updated.id ? updated : f)),
      );
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Failed to toggle flag"),
  });

  const setRolloutMutation = useMutation({
    mutationFn: (percent: number) => featureFlagService.setRollout(flag.id, percent),
    onSuccess: (updated) => {
      queryClient.setQueryData(featureFlagsQuery().queryKey, (current: typeof flag[] | undefined) =>
        current?.map((f) => (f.id === updated.id ? updated : f)),
      );
      toast.success(`${updated.label} rollout set to ${updated.rolloutPercent}%`);
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Failed to update rollout"),
  });

  return (
    <div className="space-y-2.5 border-b border-border py-3 last:border-0">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-sm font-medium text-foreground">{flag.label}</p>
            <ToneBadge tone="muted" className="normal-case">{flag.audience}</ToneBadge>
          </div>
          <p className="mt-0.5 max-w-xl text-xs text-muted-foreground">{flag.description}</p>
          <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">{flag.key}</p>
        </div>
        <Switch checked={flag.enabled} disabled={toggle.isPending} onCheckedChange={(v) => toggle.mutate(v)} />
      </div>
      <div className="flex items-center gap-3">
        <Slider
          className="max-w-xs"
          min={0}
          max={100}
          step={5}
          value={[rollout]}
          onValueChange={([v]) => setRollout(v)}
          onValueCommit={([v]) => setRolloutMutation.mutate(v)}
        />
        <span className="w-10 text-right font-mono text-xs text-muted-foreground">{rollout}%</span>
      </div>
    </div>
  );
}

export function ControlPlanePage() {
  const queryClient = useQueryClient();
  const subscription = useQuery(subscriptionQuery());
  const quotas = useQuery(usageQuotasQuery());
  const flags = useQuery(featureFlagsQuery());

  const table = useEntityTable<Tenant>({
    key: "settings.tenants",
    fetcher: (params) => tenantService.list(params),
    identify: (row) => row.id,
    columns: ["name", "region", "plan", "status", "users", "created"],
    defaultSort: { field: "name", direction: "asc" },
    defaultFilters: { status: "all" },
  });

  const changeTier = useMutation({
    mutationFn: (tier: PlanTier) => subscriptionService.changeTier(tier),
    onSuccess: (updated) => {
      queryClient.setQueryData(subscriptionQuery().queryKey, updated);
      toast.success(`Plan changed to ${titleCase(updated.tier)}`);
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Failed to change plan"),
  });

  const changeCycle = useMutation({
    mutationFn: (cycle: "monthly" | "annual") => subscriptionService.changeBillingCycle(cycle),
    onSuccess: (updated) => {
      queryClient.setQueryData(subscriptionQuery().queryKey, updated);
      toast.success(`Billing cycle set to ${updated.billingCycle}`);
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Failed to change billing cycle"),
  });

  const tenantMutate = useMutation({
    mutationFn: ({ id, action }: { id: string; action: "suspend" | "activate" }) =>
      action === "suspend" ? tenantService.suspend(id) : tenantService.activate(id),
    onSuccess: (_updated, vars) => {
      toast.success(vars.action === "suspend" ? "Tenant suspended" : "Tenant activated");
      table.refresh();
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Failed to update tenant"),
  });

  const columns = useMemo<DataGridColumn<Tenant>[]>(
    () => [
      { id: "name", header: "Tenant", sortKey: "name", cell: (t) => <span className="font-medium text-foreground">{t.name}</span> },
      { id: "region", header: "Region", sortKey: "region", cell: (t) => t.region },
      { id: "plan", header: "Plan", cell: (t) => <ToneBadge tone="muted">{titleCase(t.plan)}</ToneBadge> },
      { id: "status", header: "Status", cell: (t) => <ToneBadge tone={tenantStatusTone[t.status]}>{titleCase(t.status)}</ToneBadge> },
      { id: "users", header: "Users", align: "right", cell: (t) => formatNumber(t.usersCount) },
      { id: "created", header: "Created", align: "right", hideBelow: "md", cell: (t) => formatDate(t.createdAt) },
    ],
    [],
  );

  return (
    <div className="space-y-6">
      <section>
        <PageState
          isLoading={subscription.isLoading}
          isError={subscription.isError}
          error={subscription.error}
          onRetry={() => subscription.refetch()}
          isEmpty={!subscription.data}
          permission={Permission.SettingsManage}
          skeleton="spinner"
        >
          {subscription.data && (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-4">
                <MetricCard metric={{ id: "plan-tier", label: "Plan tier", value: 0, unit: "count" }} footer={<span className="text-sm font-semibold text-foreground">{titleCase(subscription.data.tier)}</span>} />
                <MetricCard metric={{ id: "plan-status", label: "Status", value: 0, unit: "count" }} footer={<ToneBadge tone={subscription.data.status === "active" ? "success" : "medium"}>{titleCase(subscription.data.status)}</ToneBadge>} />
                <MetricCard metric={{ id: "plan-seats", label: "Seats used", value: subscription.data.seatsUsed, unit: "count" }} footer={<span className="text-xs text-muted-foreground">of {subscription.data.seats} seats</span>} />
                <MetricCard metric={{ id: "plan-renews", label: "Renews", value: 0, unit: "count" }} footer={<span className="text-sm text-foreground">{formatDate(subscription.data.renewsAt)}</span>} />
              </div>
              <div className="panel flex flex-wrap items-end gap-4 p-4">
                <div className="space-y-1.5">
                  <Label>Plan tier</Label>
                  <Select value={subscription.data.tier} onValueChange={(v) => changeTier.mutate(v as PlanTier)}>
                    <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {planTiers.map((tier) => (
                        <SelectItem key={tier} value={tier}>{titleCase(tier)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Billing cycle</Label>
                  <Select value={subscription.data.billingCycle} onValueChange={(v) => changeCycle.mutate(v as "monthly" | "annual")}>
                    <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="annual">Annual</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <p className="text-xs text-muted-foreground">${subscription.data.pricePerSeat}/seat/month</p>
              </div>
            </div>
          )}
        </PageState>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-foreground">Usage quotas</h2>
        <PageState
          isLoading={quotas.isLoading}
          isError={quotas.isError}
          error={quotas.error}
          onRetry={() => quotas.refetch()}
          isEmpty={!quotas.data || quotas.data.length === 0}
          skeleton="rows"
        >
          <div className="panel divide-y divide-border p-4">
            {quotas.data?.map((quota) => <QuotaRow key={quota.id} quota={quota} />)}
          </div>
        </PageState>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-foreground">Feature flags</h2>
        <PageState
          isLoading={flags.isLoading}
          isError={flags.isError}
          error={flags.error}
          onRetry={() => flags.refetch()}
          isEmpty={!flags.data || flags.data.length === 0}
          skeleton="rows"
        >
          <div className="panel p-4">
            {flags.data?.map((flag) => <FeatureFlagRow key={flag.id} flag={flag} />)}
          </div>
        </PageState>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-foreground">Tenants</h2>
        <DataGrid
          columns={columns}
          rows={table.rows}
          rowKey={(t) => t.id}
          isLoading={table.isLoading}
          isFetching={table.isFetching}
          isError={table.isError}
          onRetry={() => table.refresh()}
          emptyTitle="No tenants found"
          search={table.search}
          onSearchChange={table.setSearch}
          searchPlaceholder="Search tenants…"
          sortBy={table.sortBy}
          sortDir={table.sortDir}
          onSortChange={table.toggleSort}
          page={table.page}
          pageSize={table.pageSize}
          total={table.total}
          onPageChange={table.setPage}
          onPageSizeChange={table.setPageSize}
          hiddenColumns={table.hiddenColumns}
          onToggleColumn={table.toggleColumn}
          rowActions={(t) => (
            <ActionButton
              size="sm"
              variant="ghost"
              permission={Permission.SettingsManage}
              onAction={() => tenantMutate.mutateAsync({ id: t.id, action: t.status === "suspended" ? "activate" : "suspend" })}
              confirm={{
                title: t.status === "suspended" ? `Activate ${t.name}?` : `Suspend ${t.name}?`,
                destructive: t.status !== "suspended",
                actionLabel: t.status === "suspended" ? "Activate" : "Suspend",
              }}
            >
              {t.status === "suspended" ? <CheckCircle2 className="size-3.5" /> : <Ban className="size-3.5" />}
            </ActionButton>
          )}
        />
      </section>
    </div>
  );
}
