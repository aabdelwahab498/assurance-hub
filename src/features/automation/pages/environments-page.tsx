import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Activity, Gauge, RefreshCw, ServerCog, Timer } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { EmptyState, ErrorState, LoadingRows } from "@/components/common/data-states";
import { VariableEditor } from "../components/variable-editor";
import { HealthDot } from "../components/pills";
import { environmentsQuery } from "../queries";
import { environmentService } from "@/services/automation";
import type { TestEnvironment, EnvironmentVariable } from "@/services/automation/types";
import { cn } from "@/lib/utils";
import { relativeTime, titleCase } from "../lib/format";

const propertiesSchema = z.object({
  baseUrl: z.string().url("Enter a valid URL"),
  apiUrl: z.string().url("Enter a valid URL"),
  concurrencyLimit: z.coerce.number().int().min(1, "Must be at least 1").max(64, "Max 64"),
});
type PropertiesForm = z.infer<typeof propertiesSchema>;

export function EnvironmentsPage() {
  const qc = useQueryClient();
  const { data, isPending, isError, refetch } = useQuery(environmentsQuery());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const environments = data ?? [];
  useEffect(() => {
    if (!selectedId && environments.length) setSelectedId(environments[0].id);
  }, [environments, selectedId]);

  const selected = useMemo(
    () => environments.find((e) => e.id === selectedId) ?? null,
    [environments, selectedId],
  );

  const form = useForm<PropertiesForm>({
    resolver: zodResolver(propertiesSchema),
    defaultValues: { baseUrl: "", apiUrl: "", concurrencyLimit: 1 },
  });

  useEffect(() => {
    if (selected) {
      form.reset({
        baseUrl: selected.baseUrl,
        apiUrl: selected.apiUrl,
        concurrencyLimit: selected.concurrencyLimit,
      });
    }
  }, [selected, form]);

  const patchEnv = (id: string, patch: Partial<TestEnvironment>) => {
    qc.setQueryData<TestEnvironment[]>(environmentsQuery().queryKey, (prev) =>
      (prev ?? []).map((e) => (e.id === id ? { ...e, ...patch } : e)),
    );
  };

  const saveProperties = form.handleSubmit(async (values) => {
    if (!selected) return;
    patchEnv(selected.id, values);
    try {
      await environmentService.update(selected.id, values);
      toast.success(`${selected.name} properties updated`);
    } catch {
      toast.error("Failed to update environment");
      refetch();
    }
  });

  const onVariablesChange = async (variables: EnvironmentVariable[]) => {
    if (!selected) return;
    const prevVariables = selected.variables;
    patchEnv(selected.id, { variables });
    try {
      const added = variables.filter((v) => !prevVariables.some((p) => p.id === v.id));
      const changed = variables.filter((v) =>
        prevVariables.some((p) => p.id === v.id && (p.value !== v.value || p.key !== v.key || p.scope !== v.scope || p.secret !== v.secret)),
      );
      const removed = prevVariables.filter((p) => !variables.some((v) => v.id === p.id));
      for (const v of [...added, ...changed]) {
        await environmentService.upsertVariable(selected.id, v);
      }
      for (const v of removed) {
        await environmentService.removeVariable(selected.id, v.id);
      }
      toast.success("Variables updated");
    } catch {
      toast.error("Failed to update variables");
      refetch();
    }
  };

  // TODO: backend endpoint POST /automation/environments/{id}/health-check (ASP.NET Core, Volume 6)
  const runHealthCheck = async (env: TestEnvironment) => {
    setChecking(true);
    try {
      await new Promise((r) => setTimeout(r, 900));
      const latencyMs = Math.max(20, Math.round(env.latencyMs * (0.8 + Math.random() * 0.4)));
      const status: TestEnvironment["status"] = latencyMs > 400 ? "degraded" : "healthy";
      patchEnv(env.id, { latencyMs, status, updatedAt: new Date().toISOString() });
      await environmentService.update(env.id, { latencyMs, status });
      toast.success(`${env.name} health check complete — ${latencyMs}ms`);
    } catch {
      toast.error("Health check failed");
    } finally {
      setChecking(false);
    }
  };

  if (isPending) {
    return (
      <div className="space-y-5">
        <PageHeader title="Environments" description="Environment configuration, variables and secrets." />
        <LoadingRows rows={6} columns={4} />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-5">
        <PageHeader title="Environments" description="Environment configuration, variables and secrets." />
        <div className="panel">
          <ErrorState description="Could not load environments." onRetry={() => refetch()} />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Environments"
        description="Base URLs, concurrency, variables and health for every execution environment."
        actions={
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw className="size-3.5" /> Refresh
          </Button>
        }
      />

      {environments.length === 0 ? (
        <div className="panel">
          <EmptyState title="No environments configured" description="Environments will appear here once provisioned." />
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
          <div className="panel overflow-hidden">
            <ul className="divide-y divide-border">
              {environments.map((env) => (
                <li key={env.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(env.id)}
                    aria-label={`View ${env.name} environment`}
                    className={cn(
                      "flex w-full flex-col gap-1 px-4 py-3 text-left transition-colors hover:bg-muted/50",
                      selectedId === env.id && "bg-muted",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium text-foreground">{env.name}</span>
                      <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                        <HealthDot status={env.status} /> {titleCase(env.status)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                      <Badge variant="outline" className="capitalize">
                        {env.kind}
                      </Badge>
                      <span>{env.latencyMs}ms</span>
                      <span>·</span>
                      <span>{env.uptime.toFixed(2)}% uptime</span>
                      <span>·</span>
                      <span>{env.activeRuns} active</span>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {selected && (
            <div className="space-y-4">
              <div className="panel p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-foreground">{selected.name}</h2>
                    <p className="text-xs text-muted-foreground">
                      Updated {relativeTime(selected.updatedAt)} · {selected.baseUrl}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => runHealthCheck(selected)}
                      disabled={checking}
                      aria-label={`Run health check for ${selected.name}`}
                    >
                      <Activity className="size-3.5" /> {checking ? "Checking…" : "Run health check"}
                    </Button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-md border border-border p-3">
                    <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Status</p>
                    <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium">
                      <HealthDot status={selected.status} /> {titleCase(selected.status)}
                    </p>
                  </div>
                  <div className="rounded-md border border-border p-3">
                    <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Latency</p>
                    <p className="mt-1 text-sm font-medium">{selected.latencyMs}ms</p>
                  </div>
                  <div className="rounded-md border border-border p-3">
                    <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Uptime</p>
                    <p className="mt-1 text-sm font-medium">{selected.uptime.toFixed(2)}%</p>
                  </div>
                  <div className="rounded-md border border-border p-3">
                    <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Active runs</p>
                    <p className="mt-1 text-sm font-medium">{selected.activeRuns}</p>
                  </div>
                </div>
              </div>

              <div className="panel p-4">
                <h3 className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  <ServerCog className="size-4" /> Properties
                </h3>
                <form onSubmit={saveProperties} className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="baseUrl">Base URL</Label>
                    <Input id="baseUrl" {...form.register("baseUrl")} />
                    {form.formState.errors.baseUrl && (
                      <p className="text-xs text-critical">{form.formState.errors.baseUrl.message}</p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="apiUrl">API URL</Label>
                    <Input id="apiUrl" {...form.register("apiUrl")} />
                    {form.formState.errors.apiUrl && (
                      <p className="text-xs text-critical">{form.formState.errors.apiUrl.message}</p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="concurrencyLimit">Concurrency limit</Label>
                    <Input id="concurrencyLimit" type="number" min={1} max={64} {...form.register("concurrencyLimit")} />
                    {form.formState.errors.concurrencyLimit && (
                      <p className="text-xs text-critical">{form.formState.errors.concurrencyLimit.message}</p>
                    )}
                  </div>
                  <div className="flex items-end">
                    <Button type="submit" disabled={form.formState.isSubmitting}>
                      Save properties
                    </Button>
                  </div>
                </form>
              </div>

              <div className="panel p-4">
                <h3 className="mb-3 text-sm font-semibold text-foreground">Variables</h3>
                <VariableEditor variables={selected.variables} onChange={onVariablesChange} />
              </div>

              <div className="panel p-4">
                <h3 className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  <Timer className="size-4" /> Activity
                </h3>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li className="flex items-center gap-2">
                    <Gauge className="size-3.5" /> {selected.activeRuns} run(s) currently executing against this
                    environment.
                  </li>
                  <li className="flex items-center gap-2">
                    <Activity className="size-3.5" /> Last updated {relativeTime(selected.updatedAt)}.
                  </li>
                  <li className="flex items-center gap-2">
                    <HealthDot status={selected.status} /> Current status: {titleCase(selected.status)} at{" "}
                    {selected.latencyMs}ms latency.
                  </li>
                </ul>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
