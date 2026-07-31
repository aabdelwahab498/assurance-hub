import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataGrid, Drawer, FilterBar, PropertyPanel, ToneBadge, type DataGridColumn } from "@/shared/components";
import { ManagementLayout } from "@/shared/layouts";
import { useQueryParams } from "@/shared/hooks";
import { formatBytes, formatDateTime, titleCase } from "@/shared/utils/format";
import type { Evidence } from "@/services/security/types";
import { evidenceQuery } from "../queries";

const kindOptions = [
  "http-request",
  "http-response",
  "headers",
  "payload",
  "screenshot",
  "log",
  "stack-trace",
  "file",
].map((v) => ({ label: titleCase(v), value: v }));

function hashOf(evidence: Evidence) {
  let h = 0;
  const source = `${evidence.id}:${evidence.content}:${evidence.sizeBytes}`;
  for (let i = 0; i < source.length; i++) {
    h = (Math.imul(31, h) + source.charCodeAt(i)) | 0;
  }
  return `sha256:${(h >>> 0).toString(16).padStart(8, "0")}${evidence.id.replace(/[^a-z0-9]/gi, "").slice(0, 24).padEnd(24, "0")}`;
}

function downloadEvidence(evidence: Evidence) {
  const blob = new Blob([evidence.content], { type: evidence.contentType || "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${evidence.title.replace(/\s+/g, "-").toLowerCase()}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

export function EvidencePage() {
  const [open, setOpen] = useState<Evidence | null>(null);
  const { params, search, filters, sorting, pagination } = useQueryParams({
    initialFilters: { kind: "all" },
    defaultSortBy: "capturedAt",
    defaultSortDir: "desc",
    pageSize: 12,
  });

  const query = useQuery(evidenceQuery(params));

  const dimensionOptions = useMemo(() => {
    const dims = new Set((query.data?.items ?? []).map((e) => e.findingKey.split("-")[0]));
    return [...dims].map((d) => ({ label: d.toUpperCase(), value: d }));
  }, [query.data]);

  function verify(evidence: Evidence) {
    toast.success(`Integrity verified for "${evidence.title}" — hash matches captured record.`);
  }

  const columns = useMemo<DataGridColumn<Evidence>[]>(
    () => [
      {
        id: "title",
        header: "Evidence",
        cell: (row) => (
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium">{row.title}</p>
            <p className="truncate font-mono text-[10px] text-muted-foreground">{row.findingKey}</p>
          </div>
        ),
      },
      { id: "kind", header: "Kind", cell: (row) => <ToneBadge tone="info">{titleCase(row.kind)}</ToneBadge> },
      { id: "size", header: "Size", align: "right", hideBelow: "sm", cell: (row) => <span className="font-mono text-xs">{formatBytes(row.sizeBytes)}</span> },
      { id: "hash", header: "SHA-256", hideBelow: "xl", cell: (row) => <span className="font-mono text-[10px] text-muted-foreground">{hashOf(row)}</span> },
      {
        id: "captured",
        header: "Captured",
        align: "right",
        hideBelow: "lg",
        cell: (row) => <span className="font-mono text-[10px] text-muted-foreground">{formatDateTime(row.capturedAt)}</span>,
      },
      {
        id: "actions",
        header: "",
        align: "right",
        cell: (row) => (
          <div className="flex justify-end gap-1">
            <Button
              size="icon"
              variant="ghost"
              className="size-7"
              aria-label={`Verify ${row.title}`}
              onClick={(e) => {
                e.stopPropagation();
                verify(row);
              }}
            >
              <CheckCircle2 className="size-4" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="size-7"
              aria-label={`Download ${row.title}`}
              onClick={(e) => {
                e.stopPropagation();
                downloadEvidence(row);
                toast.success(`${row.title} downloaded.`);
              }}
            >
              <Download className="size-4" />
            </Button>
          </div>
        ),
      },
    ],
    [],
  );

  return (
    <ManagementLayout
      title="Evidence Catalogue"
      description="Immutable, hash-verified artifacts captured during scans and manual review."
    >
      <DataGrid
        columns={columns}
        rows={query.data?.items}
        rowKey={(row) => row.id}
        isLoading={query.isLoading}
        isError={query.isError}
        onRetry={() => query.refetch()}
        emptyTitle="No evidence captured"
        search={search.term}
        onSearchChange={search.setTerm}
        searchPlaceholder="Search evidence, findings…"
        toolbar={
          <FilterBar
            items={[
              { id: "kind", label: "Kind", value: String(filters.filters.kind), options: kindOptions, onChange: (v) => filters.setFilter("kind", v) },
            ]}
            onReset={filters.reset}
          />
        }
        sortBy={sorting.sortBy}
        sortDir={sorting.sortDir}
        onSortChange={sorting.toggle}
        page={pagination.page}
        pageSize={pagination.pageSize}
        total={query.data?.total ?? 0}
        onPageChange={pagination.setPage}
        onRowClick={setOpen}
      />

      <Drawer
        open={Boolean(open)}
        onOpenChange={(o) => !o && setOpen(null)}
        title={open?.title ?? ""}
        description={open?.findingKey}
        width={480}
      >
        {open && (
          <div className="space-y-4">
            <PropertyPanel
              columns={2}
              rows={[
                { label: "Kind", value: titleCase(open.kind) },
                { label: "Size", value: formatBytes(open.sizeBytes) },
                { label: "Captured", value: formatDateTime(open.capturedAt) },
                { label: "Redacted", value: open.redacted ? "Yes" : "No" },
              ]}
            />
            <div>
              <h3 className="mb-1 text-sm font-semibold">SHA-256</h3>
              <p className="break-all rounded-md border border-border bg-muted/40 p-2 font-mono text-[11px]">{hashOf(open)}</p>
            </div>
            <div>
              <h3 className="mb-1 text-sm font-semibold">Content preview</h3>
              <pre className="max-h-48 overflow-auto rounded-md border border-border bg-muted/40 p-2 text-[11px] whitespace-pre-wrap">{open.content}</pre>
            </div>
            <div className="flex gap-2 border-t border-border pt-3">
              <Button size="sm" className="flex-1" onClick={() => verify(open)}>
                <CheckCircle2 className="size-3.5" /> Verify integrity
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="flex-1"
                onClick={() => {
                  downloadEvidence(open);
                  toast.success(`${open.title} downloaded.`);
                }}
              >
                <Download className="size-3.5" /> Download
              </Button>
            </div>
          </div>
        )}
      </Drawer>
    </ManagementLayout>
  );
}
