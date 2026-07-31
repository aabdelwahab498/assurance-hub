import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { z } from "zod";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { ErrorState, FormShell, SkeletonLoader, ToneBadge } from "@/shared/components";
import { ManagementLayout } from "@/shared/layouts";
import { relativeTime } from "@/shared/utils/format";
import { codeQualityGateService } from "@/services/quality";
import { qualityGateRulesQuery, qualityRulesetsQuery } from "../queries";

const unitLabel: Record<string, string> = { percent: "%", count: "", score: " pts", rating: "" };
const operatorLabel: Record<string, string> = { lt: "<", lte: "\u2264", gt: ">", gte: "\u2265", eq: "=" };

const gateSchema = z.object({
  thresholds: z.record(z.string(), z.coerce.number().min(0, "Must be zero or greater")),
  enabled: z.record(z.string(), z.boolean()),
  blocking: z.record(z.string(), z.boolean()),
});
type GateFormValues = z.infer<typeof gateSchema>;

export function QualityGatePage() {
  const client = useQueryClient();
  const rules = useQuery(qualityGateRulesQuery());
  const rulesets = useQuery(qualityRulesetsQuery());

  if (rules.isLoading) {
    return (
      <ManagementLayout title="Quality gate" description="Configure the thresholds a project must clear before its build is marked release-ready.">
        <div className="panel">
          <SkeletonLoader rows={6} columns={4} />
        </div>
      </ManagementLayout>
    );
  }

  if (rules.isError || !rules.data) {
    return (
      <ManagementLayout title="Quality gate" description="Configure the thresholds a project must clear before its build is marked release-ready.">
        <ErrorState onRetry={() => rules.refetch()} />
      </ManagementLayout>
    );
  }

  const defaultValues: GateFormValues = {
    thresholds: Object.fromEntries(rules.data.map((r) => [r.id, r.threshold])),
    enabled: Object.fromEntries(rules.data.map((r) => [r.id, r.enabled])),
    blocking: Object.fromEntries(rules.data.map((r) => [r.id, r.blocking])),
  };

  return (
    <ManagementLayout
      title="Quality gate ruleset"
      description="Configure the thresholds and fail conditions a project must clear before its build is marked release-ready."
    >
      <FormShell
        schema={gateSchema}
        defaultValues={defaultValues}
        successMessage="Quality gate configuration saved."
        onSubmit={async (values) => {
          await Promise.all(
            rules.data!.map((rule) =>
              codeQualityGateService.updateRule(rule.id, {
                threshold: values.thresholds[rule.id],
                enabled: values.enabled[rule.id],
                blocking: values.blocking[rule.id],
              }),
            ),
          );
          client.invalidateQueries({ queryKey: ["quality", "gates"] });
        }}
      >
        {(form) => (
          <div className="panel divide-y divide-border">
            {rules.data!.map((rule) => {
              const enabled = form.watch(`enabled.${rule.id}` as const);
              return (
                <div key={rule.id} className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_140px_100px_100px] sm:items-center">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">{rule.label}</p>
                    <p className="font-mono text-[11px] text-muted-foreground">
                      Fail when {operatorLabel[rule.operator]} threshold · metric: {rule.metric}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={`threshold-${rule.id}`} className="text-[10px] uppercase text-muted-foreground">
                      Threshold
                    </Label>
                    <div className="flex items-center gap-1">
                      <Input
                        id={`threshold-${rule.id}`}
                        type="number"
                        step="1"
                        disabled={!enabled}
                        className="h-8 text-xs"
                        {...form.register(`thresholds.${rule.id}` as const, { valueAsNumber: true })}
                      />
                      <span className="text-xs text-muted-foreground">{unitLabel[rule.unit]}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      id={`blocking-${rule.id}`}
                      checked={form.watch(`blocking.${rule.id}` as const)}
                      onCheckedChange={(v) => form.setValue(`blocking.${rule.id}` as const, v, { shouldDirty: true })}
                      disabled={!enabled}
                      aria-label={`Blocking condition for ${rule.label}`}
                    />
                    <Label htmlFor={`blocking-${rule.id}`} className="text-xs text-muted-foreground">
                      Blocking
                    </Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      id={`enabled-${rule.id}`}
                      checked={enabled}
                      onCheckedChange={(v) => form.setValue(`enabled.${rule.id}` as const, v, { shouldDirty: true })}
                      aria-label={`Enable ${rule.label}`}
                    />
                    <Label htmlFor={`enabled-${rule.id}`} className="text-xs text-muted-foreground">
                      Enabled
                    </Label>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </FormShell>

      <section className="panel p-4">
        <h2 className="text-sm font-semibold">Rulesets</h2>
        <p className="mb-3 text-xs text-muted-foreground">Static analysis rule packs applied during scans</p>
        {rulesets.isLoading ? (
          <SkeletonLoader rows={4} columns={4} />
        ) : rulesets.isError ? (
          <ErrorState onRetry={() => rulesets.refetch()} />
        ) : (
          <ul className="divide-y divide-border">
            {rulesets.data?.map((rs) => (
              <li key={rs.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-[13px] font-medium text-foreground">{rs.name}</p>
                    <ToneBadge tone={rs.active ? "success" : "muted"}>{rs.active ? "Active" : "Inactive"}</ToneBadge>
                  </div>
                  <p className="truncate text-[11px] text-muted-foreground">{rs.description}</p>
                </div>
                <div className="shrink-0 text-right font-mono text-[11px] text-muted-foreground">
                  <p>
                    {rs.rulesEnabled}/{rs.rulesTotal} rules · {rs.language}
                  </p>
                  <p>updated {relativeTime(rs.updatedAt)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </ManagementLayout>
  );
}
