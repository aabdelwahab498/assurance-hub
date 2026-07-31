import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ActionButton,
  EnterpriseDataGrid,
  FilterBar,
  MetricCard,
  MetricCardSkeleton,
  ToneBadge,
} from "@/shared/components";
import { MonitoringLayout } from "@/shared/layouts";
import { formatBytes, formatPercent } from "@/shared/utils/format";
import { mediaAssetsQuery, seoQueryRoot } from "@/features/seo/queries";
import { optimizationTaskService, seoIssueService } from "@/services/seo";
import type { MediaAsset } from "@/services/seo/types";
import type { MetricCardModel, QueryParams } from "@/shared/types";

const kindOptions = ["image", "video", "font"].map((v) => ({ label: v, value: v }));

export function MediaPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("all");
  const [format, setFormat] = useState("all");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);

  const params: QueryParams = {
    page,
    pageSize: 15,
    search: search || undefined,
    filters: {
      kind: kind === "all" ? undefined : kind,
      format: format === "all" ? undefined : format,
    },
  };

  const media = useQuery(mediaAssetsQuery(params));
  const rows = media.data?.items ?? [];

  const formatOptions = useMemo(() => {
    const set = new Set(rows.map((r) => r.format));
    return Array.from(set).map((f) => ({ label: f.toUpperCase(), value: f }));
  }, [rows]);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: seoQueryRoot });

  const createTaskFor = async (asset: MediaAsset) => {
    const issues = await seoIssueService.list({ filters: { category: "media" }, search: asset.url, pageSize: 1 });
    const issue = issues.items[0] ?? (await seoIssueService.list({ filters: { category: "media" }, pageSize: 1 })).items[0];
    if (!issue) throw new Error("No linked SEO finding available for this asset");
    return optimizationTaskService.createFromIssue(issue.id, {
      title: `Optimize media: ${asset.url.split("/").pop()}`,
      description: `Compress and modernize ${asset.url} (${formatBytes(asset.bytes)} → potential ${formatBytes(asset.bytes - asset.optimizedBytes)} savings).`,
    });
  };

  const createTask = useMutation({
    mutationFn: createTaskFor,
    onSuccess: () => {
      invalidate();
      toast.success("Optimization task created");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not create task"),
  });

  const bulkCreate = useMutation({
    mutationFn: async () => {
      setBulkBusy(true);
      const targets = rows.filter((r) => selected.includes(r.id));
      const results = await Promise.allSettled(targets.map((t) => createTaskFor(t)));
      const failed = results.filter((r) => r.status === "rejected").length;
      return { created: results.length - failed, failed };
    },
    onSuccess: ({ created, failed }) => {
      invalidate();
      setSelected([]);
      toast.success(`Created ${created} optimization task${created === 1 ? "" : "s"}${failed ? `, ${failed} skipped` : ""}`);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Bulk creation failed"),
    onSettled: () => setBulkBusy(false),
  });

  const pageMetrics: MetricCardModel[] = useMemo(() => {
    if (rows.length === 0) {
      return [];
    }
    const totalBytes = rows.reduce((sum, r) => sum + r.bytes, 0);
    const totalSavings = rows.reduce((sum, r) => sum + Math.max(0, r.bytes - r.optimizedBytes), 0);
    const lazyPct = Math.round((rows.filter((r) => r.lazyLoaded).length / rows.length) * 100);
    const modernPct = Math.round((rows.filter((r) => r.hasWebp || r.hasAvif).length / rows.length) * 100);
    const missingAlt = rows.filter((r) => r.kind === "image" && !r.altText).length;
    return [
      { id: "media-total", label: "Total payload (page)", value: Math.round(totalBytes / 1024), unit: "count", intent: "default", helpText: "KB across current page" },
      { id: "media-savings", label: "Potential savings", value: Math.round(totalSavings / 1024), unit: "count", intent: "warning", helpText: "KB recoverable" },
      { id: "media-lazy", label: "Lazy loaded", value: lazyPct, unit: "percent", intent: lazyPct >= 70 ? "success" : "warning" },
      { id: "media-modern", label: "Modern format coverage", value: modernPct, unit: "percent", intent: modernPct >= 70 ? "success" : "warning" },
      { id: "media-alt", label: "Missing alt text", value: missingAlt, unit: "count", intent: missingAlt > 0 ? "danger" : "success" },
    ];
  }, [rows]);

  return (
    <MonitoringLayout
      title="Media Optimization"
      description="Images, video and fonts across the crawl — weight, savings, lazy loading, responsiveness and modern-format coverage."
      actions={
        <Button variant="outline" size="sm" onClick={() => media.refetch()}>
          <RefreshCw className="size-3.5" /> Refresh
        </Button>
      }
      metrics={
        media.isLoading
          ? Array.from({ length: 5 }, (_, i) => <MetricCardSkeleton key={i} />)
          : pageMetrics.map((m) => <MetricCard key={m.id} metric={m} />)
      }
    >
      <EnterpriseDataGrid
        rows={rows}
        isLoading={media.isLoading}
        isError={media.isError}
        onRetry={() => media.refetch()}
        rowKey={(r) => r.id}
        search={search}
        onSearchChange={(v) => { setSearch(v); setPage(1); }}
        searchPlaceholder="Search URL, page, format…"
        filterBar={
          <FilterBar
            items={[
              { id: "kind", label: "Kind", value: kind, options: kindOptions, onChange: (v) => { setKind(v); setPage(1); } },
              { id: "format", label: "Format", value: format, options: formatOptions, onChange: (v) => { setFormat(v); setPage(1); } },
            ]}
            onReset={() => { setKind("all"); setFormat("all"); setPage(1); }}
          />
        }
        page={page}
        pageSize={15}
        total={media.data?.total}
        onPageChange={setPage}
        selectable
        selected={selected}
        onSelectedChange={setSelected}
        bulkActions={(ids) => (
          <ActionButton size="sm" disabled={bulkBusy || ids.length === 0} onAction={() => bulkCreate.mutateAsync()}>
            Create optimization tasks ({ids.length})
          </ActionButton>
        )}
        emptyTitle="No media assets found"
        columns={[
          { id: "url", header: "Asset", cell: (a) => <span className="max-w-[280px] truncate font-mono text-xs">{a.url}</span> },
          { id: "kind", header: "Kind", cell: (a) => <span className="capitalize">{a.kind}</span> },
          { id: "format", header: "Format", cell: (a) => <span className="font-mono text-xs uppercase">{a.format}</span> },
          { id: "bytes", header: "Size", align: "right", cell: (a) => <span className="font-mono text-xs">{formatBytes(a.bytes)}</span> },
          {
            id: "savings",
            header: "Potential savings",
            align: "right",
            cell: (a) => <span className="font-mono text-xs">{formatBytes(Math.max(0, a.bytes - a.optimizedBytes))}</span>,
          },
          {
            id: "lazy",
            header: "Lazy loading",
            cell: (a) => <ToneBadge tone={a.lazyLoaded ? "success" : "medium"}>{a.lazyLoaded ? "Enabled" : "Missing"}</ToneBadge>,
          },
          {
            id: "responsive",
            header: "Responsive srcset",
            cell: (a) => <ToneBadge tone={a.responsive ? "success" : "medium"}>{a.responsive ? "Yes" : "No"}</ToneBadge>,
          },
          {
            id: "modern",
            header: "Modern format",
            cell: (a) => (
              <ToneBadge tone={a.hasWebp || a.hasAvif ? "success" : "critical"}>
                {a.hasAvif ? "AVIF" : a.hasWebp ? "WebP" : "Legacy"}
              </ToneBadge>
            ),
          },
          {
            id: "alt",
            header: "Alt text",
            cell: (a) =>
              a.kind !== "image" ? (
                <span className="text-xs text-muted-foreground">—</span>
              ) : (
                <ToneBadge tone={a.altText ? "success" : "critical"}>{a.altText ? "Present" : "Missing"}</ToneBadge>
              ),
          },
          {
            id: "compression",
            header: "Compression score",
            align: "right",
            cell: (a) => <span className="font-mono text-xs">{formatPercent(a.compressionScore)}</span>,
          },
        ]}
        rowActions={(a) => (
          <ActionButton size="sm" variant="ghost" onAction={() => createTask.mutateAsync(a)}>
            Create task
          </ActionButton>
        )}
      />
    </MonitoringLayout>
  );
}
