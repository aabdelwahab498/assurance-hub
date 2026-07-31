import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, RotateCcw, Save, Trash2 } from "lucide-react";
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
import { ManagementLayout } from "@/shared/layouts";
import { PageState, Tabs, TabsContent, TabsList, TabsTrigger, ToneBadge } from "@/shared/components";
import { seoSettingsService } from "@/services/seo";
import type { SeoCategory, SeoSettings } from "@/services/seo/types";
import { seoSettingsQuery } from "../queries";

const categories: SeoCategory[] = [
  "technical",
  "content",
  "performance",
  "accessibility",
  "schema",
  "indexability",
  "crawlability",
  "linking",
  "media",
  "ai-readiness",
  "visibility",
];

function useDirty<T>(current: T | undefined, draft: T | null, setDraft: (v: T) => void) {
  useEffect(() => {
    if (current && draft === null) setDraft(current);
  }, [current, draft, setDraft]);
}

export function SettingsPage() {
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["seo", "settings"] });
  const query = useQuery(seoSettingsQuery());

  const [draft, setDraft] = useState<SeoSettings | null>(null);
  useDirty(query.data, draft, setDraft);

  useEffect(() => {
    if (query.data && !draft) setDraft(query.data);
  }, [query.data, draft]);

  const dirty = useMemo(() => draft && query.data && JSON.stringify(draft) !== JSON.stringify(query.data), [draft, query.data]);

  const save = useMutation({
    mutationFn: (patch: Partial<SeoSettings>) => seoSettingsService.update(patch),
    onSuccess: (updated) => {
      queryClient.setQueryData(seoSettingsQuery().queryKey, updated);
      setDraft(updated);
      invalidate();
      toast.success("Settings saved");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to save settings"),
  });

  const reset = () => query.data && setDraft(query.data);

  return (
    <ManagementLayout
      title="SEO Settings"
      description="Audit policies, scoring rules, notification routing, default reports and task templates."
    >
      <PageState
        isLoading={query.isLoading}
        isError={query.isError}
        error={query.error}
        onRetry={() => query.refetch()}
        isEmpty={!draft}
      >
        {draft && (
          <Tabs defaultValue="audit">
            <TabsList>
              <TabsTrigger value="audit">Audit Policies</TabsTrigger>
              <TabsTrigger value="scoring">Scoring Rules</TabsTrigger>
              <TabsTrigger value="notifications">Notification Rules</TabsTrigger>
              <TabsTrigger value="reports">Default Reports</TabsTrigger>
              <TabsTrigger value="templates">Task Templates</TabsTrigger>
            </TabsList>

            {/* ---------------- Audit Policies ---------------- */}
            <TabsContent value="audit" className="mt-4 space-y-4">
              <div className="panel grid gap-4 p-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label className="text-xs">Default scope</Label>
                  <Select
                    value={draft.auditPolicy.defaultScope}
                    onValueChange={(v) =>
                      setDraft({ ...draft, auditPolicy: { ...draft.auditPolicy, defaultScope: v as SeoSettings["auditPolicy"]["defaultScope"] } })
                    }
                  >
                    <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="full-site">Full site</SelectItem>
                      <SelectItem value="section">Section</SelectItem>
                      <SelectItem value="single-page">Single page</SelectItem>
                      <SelectItem value="sitemap">Sitemap</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Max pages per crawl</Label>
                  <Input
                    type="number"
                    min={1}
                    value={draft.auditPolicy.maxPages}
                    onChange={(e) => setDraft({ ...draft, auditPolicy: { ...draft.auditPolicy, maxPages: Number(e.target.value) } })}
                    className="h-9"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Schedule</Label>
                  <Select
                    value={draft.auditPolicy.schedule}
                    onValueChange={(v) => setDraft({ ...draft, auditPolicy: { ...draft.auditPolicy, schedule: v as SeoSettings["auditPolicy"]["schedule"] } })}
                  >
                    <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="manual">Manual</SelectItem>
                      <SelectItem value="daily">Daily</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Excluded paths (comma separated)</Label>
                  <Input
                    value={(draft.auditPolicy as unknown as { excludedPaths?: string[] }).excludedPaths?.join(", ") ?? ""}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        auditPolicy: {
                          ...draft.auditPolicy,
                          ...({ excludedPaths: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) } as never),
                        },
                      })
                    }
                    placeholder="/admin, /internal"
                    className="h-9"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">User agent</Label>
                  <Input
                    value={(draft.auditPolicy as unknown as { userAgent?: string }).userAgent ?? "SeoAuditBot/1.0"}
                    onChange={(e) =>
                      setDraft({ ...draft, auditPolicy: { ...draft.auditPolicy, ...({ userAgent: e.target.value } as never) } })
                    }
                    className="h-9"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 rounded-md border border-border p-3">
                  <div>
                    <p className="text-sm font-medium">Respect robots.txt</p>
                    <p className="text-xs text-muted-foreground">Skip disallowed paths during crawl</p>
                  </div>
                  <Switch
                    checked={draft.auditPolicy.respectRobots}
                    onCheckedChange={(v) => setDraft({ ...draft, auditPolicy: { ...draft.auditPolicy, respectRobots: v } })}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 rounded-md border border-border p-3">
                  <div>
                    <p className="text-sm font-medium">Include subdomains</p>
                  </div>
                  <Switch
                    checked={draft.auditPolicy.includeSubdomains}
                    onCheckedChange={(v) => setDraft({ ...draft, auditPolicy: { ...draft.auditPolicy, includeSubdomains: v } })}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 rounded-md border border-border p-3">
                  <div>
                    <p className="text-sm font-medium">Block deployment on critical</p>
                  </div>
                  <Switch
                    checked={draft.auditPolicy.blockDeploymentOnCritical}
                    onCheckedChange={(v) => setDraft({ ...draft, auditPolicy: { ...draft.auditPolicy, blockDeploymentOnCritical: v } })}
                  />
                </div>
              </div>
              <TabFooter
                dirty={Boolean(dirty)}
                pending={save.isPending}
                onSave={() => save.mutate({ auditPolicy: draft.auditPolicy })}
                onReset={reset}
              />
            </TabsContent>

            {/* ---------------- Scoring Rules ---------------- */}
            <TabsContent value="scoring" className="mt-4 space-y-4">
              <ScoringRulesTab draft={draft} setDraft={setDraft} />
              <TabFooter
                dirty={Boolean(dirty) && Math.abs(draft.scoringRules.reduce((sum, r) => sum + r.weight, 0) - 100) < 0.01}
                pending={save.isPending}
                onSave={() => save.mutate({ scoringRules: draft.scoringRules })}
                onReset={reset}
              />
            </TabsContent>

            {/* ---------------- Notification Rules ---------------- */}
            <TabsContent value="notifications" className="mt-4 space-y-4">
              <div className="panel divide-y divide-border">
                {draft.notificationRules.map((rule, index) => (
                  <div key={rule.id} className="grid gap-3 p-3 sm:grid-cols-[1fr_140px_1fr_auto_auto]">
                    <div className="space-y-1">
                      <Label className="text-[10px] uppercase text-muted-foreground">Event</Label>
                      <p className="text-sm capitalize">{rule.event.replace("-", " ")}</p>
                    </div>
                    <Select
                      value={rule.channel}
                      onValueChange={(v) => {
                        const next = [...draft.notificationRules];
                        next[index] = { ...rule, channel: v as SeoSettings["notificationRules"][number]["channel"] };
                        setDraft({ ...draft, notificationRules: next });
                      }}
                    >
                      <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="email">Email</SelectItem>
                        <SelectItem value="slack">Slack</SelectItem>
                        <SelectItem value="webhook">Webhook</SelectItem>
                        <SelectItem value="in-app">In-app</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input
                      value={rule.target}
                      onChange={(e) => {
                        const next = [...draft.notificationRules];
                        next[index] = { ...rule, target: e.target.value };
                        setDraft({ ...draft, notificationRules: next });
                      }}
                      placeholder="Recipient / channel / URL"
                      className="h-9"
                    />
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={rule.enabled}
                        onCheckedChange={(v) => {
                          const next = [...draft.notificationRules];
                          next[index] = { ...rule, enabled: v };
                          setDraft({ ...draft, notificationRules: next });
                        }}
                      />
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-9"
                      onClick={() => setDraft({ ...draft, notificationRules: draft.notificationRules.filter((r) => r.id !== rule.id) })}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                ))}
                {draft.notificationRules.length === 0 && (
                  <p className="p-4 text-sm text-muted-foreground">No notification rules configured.</p>
                )}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setDraft({
                    ...draft,
                    notificationRules: [
                      ...draft.notificationRules,
                      { id: `rule-${Date.now()}`, event: "audit-complete", channel: "email", target: "", enabled: true },
                    ],
                  })
                }
              >
                <Plus className="size-3.5" /> Add rule
              </Button>
              <TabFooter
                dirty={Boolean(dirty)}
                pending={save.isPending}
                onSave={() => save.mutate({ notificationRules: draft.notificationRules })}
                onReset={reset}
              />
            </TabsContent>

            {/* ---------------- Default Reports ---------------- */}
            <TabsContent value="reports" className="mt-4 space-y-4">
              <div className="panel divide-y divide-border">
                {draft.defaultReports.map((report, index) => (
                  <div key={report.kind} className="flex items-center justify-between gap-3 p-3">
                    <div>
                      <p className="text-sm font-medium capitalize">{report.kind}</p>
                      <p className="text-xs text-muted-foreground uppercase">{report.format}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Select
                        value={report.format}
                        onValueChange={(v) => {
                          const next = [...draft.defaultReports];
                          next[index] = { ...report, format: v as SeoSettings["defaultReports"][number]["format"] };
                          setDraft({ ...draft, defaultReports: next });
                        }}
                      >
                        <SelectTrigger className="h-9 w-28"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pdf">PDF</SelectItem>
                          <SelectItem value="csv">CSV</SelectItem>
                          <SelectItem value="json">JSON</SelectItem>
                          <SelectItem value="xlsx">XLSX</SelectItem>
                        </SelectContent>
                      </Select>
                      <Switch
                        checked={report.enabled}
                        onCheckedChange={(v) => {
                          const next = [...draft.defaultReports];
                          next[index] = { ...report, enabled: v };
                          setDraft({ ...draft, defaultReports: next });
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <TabFooter
                dirty={Boolean(dirty)}
                pending={save.isPending}
                onSave={() => save.mutate({ defaultReports: draft.defaultReports })}
                onReset={reset}
              />
            </TabsContent>

            {/* ---------------- Task Templates ---------------- */}
            <TabsContent value="templates" className="mt-4 space-y-4">
              <div className="space-y-3">
                {draft.taskTemplates.map((template, index) => (
                  <div key={template.id} className="panel grid gap-3 p-3 sm:grid-cols-[1fr_140px_140px_100px_auto]">
                    <Input
                      value={template.name}
                      onChange={(e) => {
                        const next = [...draft.taskTemplates];
                        next[index] = { ...template, name: e.target.value };
                        setDraft({ ...draft, taskTemplates: next });
                      }}
                      className="h-9"
                    />
                    <Select
                      value={template.category}
                      onValueChange={(v) => {
                        const next = [...draft.taskTemplates];
                        next[index] = { ...template, category: v as SeoCategory };
                        setDraft({ ...draft, taskTemplates: next });
                      }}
                    >
                      <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {categories.map((c) => (
                          <SelectItem key={c} value={c}>{c}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select
                      value={template.difficulty}
                      onValueChange={(v) => {
                        const next = [...draft.taskTemplates];
                        next[index] = { ...template, difficulty: v as SeoSettings["taskTemplates"][number]["difficulty"] };
                        setDraft({ ...draft, taskTemplates: next });
                      }}
                    >
                      <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="trivial">Trivial</SelectItem>
                        <SelectItem value="easy">Easy</SelectItem>
                        <SelectItem value="moderate">Moderate</SelectItem>
                        <SelectItem value="hard">Hard</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input
                      type="number"
                      min={0}
                      value={template.estimatedHours}
                      onChange={(e) => {
                        const next = [...draft.taskTemplates];
                        next[index] = { ...template, estimatedHours: Number(e.target.value) };
                        setDraft({ ...draft, taskTemplates: next });
                      }}
                      className="h-9"
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-9"
                      onClick={() => setDraft({ ...draft, taskTemplates: draft.taskTemplates.filter((t) => t.id !== template.id) })}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                ))}
                {draft.taskTemplates.length === 0 && (
                  <p className="text-sm text-muted-foreground">No task templates configured.</p>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      taskTemplates: [
                        ...draft.taskTemplates,
                        {
                          id: `template-${Date.now()}`,
                          name: "New template",
                          category: "technical",
                          difficulty: "moderate",
                          estimatedHours: 2,
                          checklist: [],
                        },
                      ],
                    })
                  }
                >
                  <Plus className="size-3.5" /> Add template
                </Button>
              </div>
              <TabFooter
                dirty={Boolean(dirty)}
                pending={save.isPending}
                onSave={() => save.mutate({ taskTemplates: draft.taskTemplates })}
                onReset={reset}
              />
            </TabsContent>
          </Tabs>
        )}
      </PageState>
    </ManagementLayout>
  );
}

function TabFooter({
  dirty,
  pending,
  onSave,
  onReset,
}: {
  dirty: boolean;
  pending: boolean;
  onSave: () => void;
  onReset: () => void;
}) {
  return (
    <div className="flex items-center gap-2 border-t border-border pt-3">
      <Button size="sm" disabled={!dirty || pending} onClick={onSave}>
        <Save className="size-3.5" /> Save changes
      </Button>
      <Button size="sm" variant="outline" disabled={!dirty || pending} onClick={onReset}>
        <RotateCcw className="size-3.5" /> Reset
      </Button>
      {dirty && <span className="text-xs text-muted-foreground">Unsaved changes</span>}
    </div>
  );
}

function ScoringRulesTab({
  draft,
  setDraft,
}: {
  draft: SeoSettings;
  setDraft: (v: SeoSettings) => void;
}) {
  const total = draft.scoringRules.reduce((sum, r) => sum + r.weight, 0);
  const balanced = Math.abs(total - 100) < 0.01;

  return (
    <div className="space-y-3">
      <div className="panel divide-y divide-border">
        {draft.scoringRules.map((rule, index) => (
          <div key={rule.category} className="grid items-center gap-3 p-3 sm:grid-cols-[1fr_100px_100px_100px]">
            <p className="text-sm font-medium capitalize">{rule.category}</p>
            <div className="space-y-1">
              <Label className="text-[10px] uppercase text-muted-foreground">Weight %</Label>
              <Input
                type="number"
                min={0}
                max={100}
                value={rule.weight}
                onChange={(e) => {
                  const next = [...draft.scoringRules];
                  next[index] = { ...rule, weight: Number(e.target.value) };
                  setDraft({ ...draft, scoringRules: next });
                }}
                className="h-9"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] uppercase text-muted-foreground">Warn ≤</Label>
              <Input
                type="number"
                min={0}
                max={100}
                value={rule.warnThreshold}
                onChange={(e) => {
                  const next = [...draft.scoringRules];
                  next[index] = { ...rule, warnThreshold: Number(e.target.value) };
                  setDraft({ ...draft, scoringRules: next });
                }}
                className="h-9"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] uppercase text-muted-foreground">Fail ≤</Label>
              <Input
                type="number"
                min={0}
                max={100}
                value={rule.failThreshold}
                onChange={(e) => {
                  const next = [...draft.scoringRules];
                  next[index] = { ...rule, failThreshold: Number(e.target.value) };
                  setDraft({ ...draft, scoringRules: next });
                }}
                className="h-9"
              />
            </div>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <span className="text-sm">Total weight:</span>
        <ToneBadge tone={balanced ? "success" : "critical"} className="font-mono">
          {total}%
        </ToneBadge>
        {!balanced && <span className="text-xs text-destructive">Weights must total 100% before saving.</span>}
      </div>
    </div>
  );
}
