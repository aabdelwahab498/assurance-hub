import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ManagementLayout } from "@/shared/layouts";
import { Switch } from "@/components/ui/switch";
import { LoadingState } from "@/shared/components";
import { relativeTime, titleCase } from "@/shared/utils/format";
import { releaseSettingsService } from "@/services/release";
import { releasePoliciesQuery } from "../queries";

export function PoliciesPage({
  title = "Release Policies",
  description = "Thresholds, approval rules and certificate policies enforced by every readiness evaluation.",
}: {
  title?: string;
  description?: string;
}) {
  const client = useQueryClient();
  const policies = useQuery(releasePoliciesQuery());
  const categories = [...new Set((policies.data ?? []).map((p) => p.category))];

  return (
    <ManagementLayout title={title} description={description}>
      {policies.isLoading && <LoadingState label="Loading policies…" />}
      <div className="grid gap-3 xl:grid-cols-2">
        {categories.map((category) => (
          <section key={category} className="panel">
            <header className="border-b border-border px-4 py-2.5">
              <h3 className="text-sm font-semibold">{titleCase(category)} policies</h3>
            </header>
            <ul className="divide-y divide-border">
              {(policies.data ?? [])
                .filter((p) => p.category === category)
                .map((policy) => (
                  <li key={policy.id} className="flex items-start gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-medium">{policy.name}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{policy.description}</p>
                      <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                        {policy.value} · updated {relativeTime(policy.updatedAt)}
                      </p>
                    </div>
                    <Switch
                      checked={policy.enabled}
                      aria-label={policy.name}
                      onCheckedChange={(enabled) =>
                        releaseSettingsService
                          .updatePolicy(policy.id, { enabled })
                          .then(() => client.invalidateQueries({ queryKey: ["release", "policies"] }))
                      }
                    />
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </ManagementLayout>
  );
}
