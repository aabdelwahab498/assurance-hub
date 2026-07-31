import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useBlocker } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, RotateCcw, Save } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const schema = z.object({
  defaultRunner: z.enum(["playwright", "selenium", "cypress", "appium", "k6", "postman"]),
  defaultEnvironment: z.enum(["development", "testing", "staging", "production"]),
  retryCount: z.coerce.number().int().min(0).max(5),
  retryDelaySeconds: z.coerce.number().int().min(0).max(300),
  timeoutSeconds: z.coerce.number().int().min(5).max(1800),
  maxParallelRuns: z.coerce.number().int().min(1).max(64),
  maxParallelPerSuite: z.coerce.number().int().min(1).max(16),
  notifyOnFailure: z.boolean(),
  notifyOnFlaky: z.boolean(),
  notifyChannel: z.enum(["email", "slack", "teams", "webhook"]),
  retentionDays: z.coerce.number().int().min(1).max(365),
  artifactRetentionDays: z.coerce.number().int().min(1).max(180),
  integrationJira: z.boolean(),
  integrationSlack: z.boolean(),
});
type FormValues = z.infer<typeof schema>;

const CACHE_KEY = ["automation", "settings"] as const;

const defaults: FormValues = {
  defaultRunner: "playwright",
  defaultEnvironment: "testing",
  retryCount: 2,
  retryDelaySeconds: 15,
  timeoutSeconds: 120,
  maxParallelRuns: 8,
  maxParallelPerSuite: 3,
  notifyOnFailure: true,
  notifyOnFlaky: true,
  notifyChannel: "slack",
  retentionDays: 90,
  artifactRetentionDays: 30,
  integrationJira: true,
  integrationSlack: true,
};

function Section({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 rounded-lg border border-border bg-card p-4">
      <div>
        <h2 className="text-sm font-semibold">{title}</h2>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">{children}</div>
    </section>
  );
}

export function AutomationSettingsPage() {
  const qc = useQueryClient();
  const [savedValues, setSavedValues] = useState<FormValues>(() => qc.getQueryData<FormValues>(CACHE_KEY) ?? defaults);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: savedValues,
    mode: "onBlur",
  });
  const { isDirty, isSubmitting } = form.formState;

  useBlocker({
    shouldBlockFn: () => isDirty && !isSubmitting,
    enableBeforeUnload: () => isDirty,
    withResolver: false,
  });

  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (isDirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  const onSubmit = form.handleSubmit((values) => {
    // TODO: persist via PUT /api/automation/settings once the ASP.NET Core endpoint exists.
    qc.setQueryData(CACHE_KEY, values);
    setSavedValues(values);
    form.reset(values);
    toast.success("Settings saved");
  });

  const onReset = () => {
    form.reset(savedValues);
    toast.success("Changes reverted");
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Automation Settings" description="Runner defaults, retries, timeouts and notification policies." />

      <form onSubmit={onSubmit} className="space-y-4">
        <Section title="Execution defaults" description="Applied to new suites and manual runs unless overridden.">
          <div className="space-y-1.5">
            <Label htmlFor="defaultRunner">Default runner</Label>
            <Select value={form.watch("defaultRunner")} onValueChange={(v) => form.setValue("defaultRunner", v as FormValues["defaultRunner"], { shouldDirty: true })}>
              <SelectTrigger id="defaultRunner" className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["playwright", "selenium", "cypress", "appium", "k6", "postman"].map((r) => (
                  <SelectItem key={r} value={r} className="capitalize">
                    {r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="defaultEnvironment">Default environment</Label>
            <Select value={form.watch("defaultEnvironment")} onValueChange={(v) => form.setValue("defaultEnvironment", v as FormValues["defaultEnvironment"], { shouldDirty: true })}>
              <SelectTrigger id="defaultEnvironment" className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["development", "testing", "staging", "production"].map((r) => (
                  <SelectItem key={r} value={r} className="capitalize">
                    {r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </Section>

        <Section title="Retries & timeouts" description="Control resiliency of automated executions.">
          <div className="space-y-1.5">
            <Label htmlFor="retryCount">Retry count</Label>
            <Input id="retryCount" type="number" min={0} max={5} {...form.register("retryCount")} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="retryDelaySeconds">Retry delay (seconds)</Label>
            <Input id="retryDelaySeconds" type="number" min={0} max={300} {...form.register("retryDelaySeconds")} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="timeoutSeconds">Step timeout (seconds)</Label>
            <Input id="timeoutSeconds" type="number" min={5} max={1800} {...form.register("timeoutSeconds")} />
          </div>
        </Section>

        <Section title="Parallelism" description="Caps for concurrent executions across the grid.">
          <div className="space-y-1.5">
            <Label htmlFor="maxParallelRuns">Max parallel runs</Label>
            <Input id="maxParallelRuns" type="number" min={1} max={64} {...form.register("maxParallelRuns")} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="maxParallelPerSuite">Max parallel per suite</Label>
            <Input id="maxParallelPerSuite" type="number" min={1} max={16} {...form.register("maxParallelPerSuite")} />
          </div>
        </Section>

        <Section title="Notifications" description="Who gets notified and through which channel.">
          <div className="flex items-center justify-between gap-3 rounded-md border border-border p-2.5">
            <Label htmlFor="notifyOnFailure" className="text-sm font-normal">
              Notify on failure
            </Label>
            <Switch id="notifyOnFailure" checked={form.watch("notifyOnFailure")} onCheckedChange={(v) => form.setValue("notifyOnFailure", v, { shouldDirty: true })} />
          </div>
          <div className="flex items-center justify-between gap-3 rounded-md border border-border p-2.5">
            <Label htmlFor="notifyOnFlaky" className="text-sm font-normal">
              Notify on flaky detection
            </Label>
            <Switch id="notifyOnFlaky" checked={form.watch("notifyOnFlaky")} onCheckedChange={(v) => form.setValue("notifyOnFlaky", v, { shouldDirty: true })} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="notifyChannel">Notification channel</Label>
            <Select value={form.watch("notifyChannel")} onValueChange={(v) => form.setValue("notifyChannel", v as FormValues["notifyChannel"], { shouldDirty: true })}>
              <SelectTrigger id="notifyChannel" className="h-9 w-full text-xs sm:w-64">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["email", "slack", "teams", "webhook"].map((c) => (
                  <SelectItem key={c} value={c} className="capitalize">
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </Section>

        <Section title="Retention" description="How long results and artifacts are kept.">
          <div className="space-y-1.5">
            <Label htmlFor="retentionDays">Run history retention (days)</Label>
            <Input id="retentionDays" type="number" min={1} max={365} {...form.register("retentionDays")} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="artifactRetentionDays">Artifact retention (days)</Label>
            <Input id="artifactRetentionDays" type="number" min={1} max={180} {...form.register("artifactRetentionDays")} />
          </div>
        </Section>

        <Section title="Integrations" description="Third-party systems connected to automation events.">
          <div className="flex items-center justify-between gap-3 rounded-md border border-border p-2.5">
            <Label htmlFor="integrationJira" className="text-sm font-normal">
              Jira issue sync
            </Label>
            <Switch id="integrationJira" checked={form.watch("integrationJira")} onCheckedChange={(v) => form.setValue("integrationJira", v, { shouldDirty: true })} />
          </div>
          <div className="flex items-center justify-between gap-3 rounded-md border border-border p-2.5">
            <Label htmlFor="integrationSlack" className="text-sm font-normal">
              Slack alerts
            </Label>
            <Switch id="integrationSlack" checked={form.watch("integrationSlack")} onCheckedChange={(v) => form.setValue("integrationSlack", v, { shouldDirty: true })} />
          </div>
        </Section>

        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
          <Button type="submit" size="sm" disabled={!isDirty || isSubmitting} aria-busy={isSubmitting}>
            {isSubmitting ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
            Save changes
          </Button>
          <Button type="button" size="sm" variant="outline" disabled={!isDirty || isSubmitting} onClick={onReset}>
            <RotateCcw className="size-3.5" /> Reset
          </Button>
          {isDirty && (
            <span className="text-xs text-muted-foreground" role="status">
              Unsaved changes
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
