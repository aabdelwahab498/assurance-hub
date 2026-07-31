import { useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { ErrorState, LoadingState, SeverityBadge, ToneBadge } from "@/shared/components";
import { ManagementLayout } from "@/shared/layouts";
import { titleCase, relativeTime } from "@/shared/utils/format";
import type { SecurityPolicy } from "@/services/security/types";
import { policyService } from "@/services/security";
import { policiesQuery, severityRulesQuery } from "../queries";

const enforcementTone: Record<SecurityPolicy["enforcement"], "critical" | "medium" | "muted"> = {
  block: "critical",
  warn: "medium",
  monitor: "muted",
};

export function PoliciesPage() {
  const client = useQueryClient();
  const params = { pageSize: 500 };
  const policies = useQuery(policiesQuery(params));
  const rules = useQuery(severityRulesQuery());
  const queryKey = ["security", "policies", params];

  const categories = useMemo(() => {
    const items = policies.data?.items ?? [];
    return [...new Set(items.map((p) => p.domain))];
  }, [policies.data]);

  function toggle(policy: SecurityPolicy, enabled: boolean) {
    policyService
      .toggle(policy.id, enabled)
      .then((updated) => {
        client.setQueryData<typeof policies.data>(queryKey, (prev) =>
          prev ? { ...prev, items: prev.items.map((p) => (p.id === updated.id ? updated : p)) } : prev,
        );
        toast.success(`${policy.name} ${enabled ? "enabled" : "disabled"}.`);
      })
      .catch(() => toast.error("Could not update the policy."));
  }

  if (policies.isLoading) return <LoadingState label="Loading security policies…" />;
  if (policies.isError) return <ErrorState onRetry={() => policies.refetch()} />;

  const items = policies.data?.items ?? [];

  return (
    <ManagementLayout
      title="Security Policies"
      description="Enforcement rules, severity thresholds and standards mapping applied across every scan."
    >
      {items.length === 0 ? (
        <div className="panel p-8 text-center text-sm text-muted-foreground">No security policies configured.</div>
      ) : (
        <div className="grid gap-3 xl:grid-cols-2">
          {categories.map((category) => (
            <section key={category} className="panel">
              <header className="border-b border-border px-4 py-2.5">
                <h3 className="text-sm font-semibold">{titleCase(category)} policies</h3>
              </header>
              <ul className="divide-y divide-border">
                {items
                  .filter((p) => p.domain === category)
                  .map((policy) => (
                    <li key={policy.id} className="flex items-start gap-3 px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[13px] font-medium">{policy.name}</p>
                          <SeverityBadge severity={policy.severity} />
                          <ToneBadge tone={enforcementTone[policy.enforcement]}>{titleCase(policy.enforcement)}</ToneBadge>
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">{policy.description}</p>
                        <p className="mt-1 text-[10px] text-muted-foreground">
                          {policy.violations} violations · applies to {policy.appliesTo.join(", ") || "all assets"} · updated {relativeTime(policy.updatedAt)}
                        </p>
                      </div>
                      <Switch
                        checked={policy.enabled}
                        aria-label={`Toggle ${policy.name}`}
                        onCheckedChange={(enabled) => toggle(policy, enabled)}
                      />
                    </li>
                  ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <section className="panel">
        <header className="border-b border-border px-4 py-2.5">
          <h3 className="text-sm font-semibold">Severity thresholds</h3>
        </header>
        {rules.isLoading && <LoadingState label="Loading severity rules…" />}
        {rules.isError && <ErrorState onRetry={() => rules.refetch()} />}
        {!rules.isLoading && !rules.isError && (
          <ul className="divide-y divide-border">
            {(rules.data ?? []).map((rule) => (
              <li key={rule.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-[13px] font-medium">{rule.name}</p>
                  <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">{rule.condition}</p>
                </div>
                <div className="flex items-center gap-2">
                  <SeverityBadge severity={rule.resultSeverity} />
                  <ToneBadge tone={rule.enabled ? "success" : "muted"}>{rule.enabled ? "Enabled" : "Disabled"}</ToneBadge>
                </div>
              </li>
            ))}
            {!(rules.data ?? []).length && (
              <li className="px-4 py-6 text-center text-xs text-muted-foreground">No severity rules configured.</li>
            )}
          </ul>
        )}
      </section>
    </ManagementLayout>
  );
}
