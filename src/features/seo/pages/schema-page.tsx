import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  CoverageBarChart,
  DataGrid,
  type DataGridColumn,
  Drawer,
  FilterBar,
  PageState,
  SchemaCoverageGrid,
  SchemaViewer,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  ToneBadge,
} from "@/shared/components";
import { ManagementLayout } from "@/shared/layouts";
import { schemaService } from "@/services/seo";
import type { SchemaEntity, SchemaTypeName } from "@/services/seo/types";
import { schemaCoverageQuery, schemaEntitiesQuery, seoAuditPagesQuery, seoAuditsQuery } from "../queries";

const schemaTypes: SchemaTypeName[] = [
  "Organization",
  "LocalBusiness",
  "Product",
  "Article",
  "FAQPage",
  "BreadcrumbList",
  "Review",
  "VideoObject",
  "Event",
  "JobPosting",
  "Custom",
];

export function SchemaPage() {
  const queryClient = useQueryClient();
  const auditsQuery = useQuery(seoAuditsQuery({ page: 1, pageSize: 1 }));
  const auditId = auditsQuery.data?.items[0]?.id ?? "";
  const pagesQuery = useQuery({ ...seoAuditPagesQuery(auditId, { page: 1, pageSize: 50 }), enabled: Boolean(auditId) });

  const [typeFilter, setTypeFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<SchemaEntity | null>(null);
  const [generateOpen, setGenerateOpen] = useState(false);
  const [genType, setGenType] = useState<SchemaTypeName>("Organization");
  const [genPageId, setGenPageId] = useState("");

  const [validateType, setValidateType] = useState<SchemaTypeName>("Organization");
  const [validateJson, setValidateJson] = useState('{\n  "@context": "https://schema.org",\n  "@type": "Organization",\n  "name": ""\n}');
  const [validateResult, setValidateResult] = useState<{ valid: boolean; errors: string[]; warnings: string[] } | null>(null);

  const coverage = useQuery(schemaCoverageQuery());
  const entities = useQuery(
    schemaEntitiesQuery({ page: 1, pageSize: 50, search, filters: typeFilter !== "all" ? { type: typeFilter } : {} }),
  );

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["seo", "schema"] });

  const generate = useMutation({
    mutationFn: () => schemaService.generate(genType, genPageId),
    onSuccess: (entity) => {
      invalidate();
      toast.success(`Generated ${entity.type} schema`);
      setGenerateOpen(false);
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Generation failed"),
  });

  const validate = useMutation({
    mutationFn: () => {
      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(validateJson);
      } catch {
        throw new Error("Invalid JSON payload");
      }
      return schemaService.validate(parsed, validateType);
    },
    onSuccess: (result) => {
      setValidateResult(result);
      toast[result.valid ? "success" : "warning" in toast ? "warning" : "message"](
        result.valid ? "Schema is valid" : "Schema has issues",
      );
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Validation failed"),
  });

  const coverageBars = useMemo(
    () => (coverage.data ?? []).map((c) => ({ label: c.type, value: c.coverage })),
    [coverage.data],
  );

  const columns: DataGridColumn<SchemaEntity>[] = [
    { id: "type", header: "Type", cell: (r) => <span className="text-sm font-medium">{r.customName ?? r.type}</span> },
    { id: "url", header: "URL", hideBelow: "md", cell: (r) => <span className="truncate font-mono text-xs">{r.url}</span> },
    { id: "valid", header: "Valid", cell: (r) => <ToneBadge tone={r.valid ? "success" : "critical"}>{r.valid ? "Valid" : "Invalid"}</ToneBadge> },
    { id: "required", header: "Required", align: "right", hideBelow: "lg", cell: (r) => <span className="font-mono text-xs">{r.requiredCoverage}%</span> },
    { id: "recommended", header: "Recommended", align: "right", hideBelow: "lg", cell: (r) => <span className="font-mono text-xs">{r.recommendedCoverage}%</span> },
  ];

  return (
    <ManagementLayout
      title="Schema Center"
      description="Structured data coverage, validation and generation across the crawled site."
      actions={
        <Button size="sm" onClick={() => setGenerateOpen(true)}>Generate schema</Button>
      }
    >
      <PageState isLoading={coverage.isLoading} isError={coverage.isError} onRetry={() => coverage.refetch()}>
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <SchemaCoverageGrid coverage={coverage.data ?? []} />
          <div className="panel p-3">
            <CoverageBarChart data={coverageBars} />
          </div>
        </div>
      </PageState>

      <Tabs defaultValue="entities">
        <TabsList>
          <TabsTrigger value="entities">Entities</TabsTrigger>
          <TabsTrigger value="validate">Validate</TabsTrigger>
        </TabsList>
        <TabsContent value="entities" className="space-y-3">
          <FilterBar
            items={[
              { id: "type", label: "Type", value: typeFilter, onChange: setTypeFilter, options: schemaTypes.map((t) => ({ label: t, value: t })) },
            ]}
            onReset={() => setTypeFilter("all")}
          />
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
            <DataGrid
              columns={columns}
              rows={entities.data?.items}
              rowKey={(r) => r.id}
              isLoading={entities.isLoading}
              isError={entities.isError}
              onRetry={() => entities.refetch()}
              search={search}
              onSearchChange={setSearch}
              searchPlaceholder="Search schema entities…"
              onRowClick={setSelected}
              emptyTitle="No schema entities found"
            />
            <div className="panel min-h-[200px] p-4">
              {selected ? (
                <SchemaViewer entity={selected} />
              ) : (
                <p className="text-sm text-muted-foreground">Select an entity to inspect its structured data.</p>
              )}
            </div>
          </div>
        </TabsContent>
        <TabsContent value="validate" className="space-y-3">
          <div className="panel space-y-3 p-4">
            <div className="flex flex-wrap items-center gap-3">
              <Select value={validateType} onValueChange={(v) => setValidateType(v as SchemaTypeName)}>
                <SelectTrigger className="h-9 w-[220px] text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {schemaTypes.map((t) => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button size="sm" disabled={validate.isPending} onClick={() => validate.mutate()}>Validate</Button>
            </div>
            <Textarea value={validateJson} onChange={(e) => setValidateJson(e.target.value)} rows={12} className="font-mono text-xs" />
            {validateResult && (
              <div className="space-y-2">
                <ToneBadge tone={validateResult.valid ? "success" : "critical"}>{validateResult.valid ? "Valid" : "Invalid"}</ToneBadge>
                {validateResult.errors.length > 0 && (
                  <ul className="space-y-1 rounded-md border border-destructive/40 bg-destructive/5 p-2.5 text-xs text-destructive">
                    {validateResult.errors.map((e) => <li key={e}>{e}</li>)}
                  </ul>
                )}
                {validateResult.warnings.length > 0 && (
                  <ul className="space-y-1 rounded-md border border-[var(--chart-4)]/40 bg-[var(--chart-4)]/5 p-2.5 text-xs">
                    {validateResult.warnings.map((w) => <li key={w}>{w}</li>)}
                  </ul>
                )}
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

      <Drawer open={generateOpen} onOpenChange={setGenerateOpen} title="Generate schema" description="Create a new structured data entity for a page.">
        <div className="space-y-3">
          <Select value={genType} onValueChange={(v) => setGenType(v as SchemaTypeName)}>
            <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              {schemaTypes.map((t) => (
                <SelectItem key={t} value={t}>{t}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={genPageId} onValueChange={setGenPageId}>
            <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="Select a page" /></SelectTrigger>
            <SelectContent>
              {(pagesQuery.data?.items ?? []).map((p) => (
                <SelectItem key={p.id} value={p.id}>{p.path}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button size="sm" disabled={!genPageId || generate.isPending} onClick={() => generate.mutate()}>Generate</Button>
        </div>
      </Drawer>
    </ManagementLayout>
  );
}
