import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Download, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DataGrid,
  Drawer,
  FilterBar,
  PropertyPanel,
  SeverityBadge,
  ToneBadge,
  type DataGridColumn,
} from "@/shared/components";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ManagementLayout } from "@/shared/layouts";
import { useQueryParams } from "@/shared/hooks";
import { formatDateTime, relativeTime, titleCase } from "@/shared/utils/format";
import { qualityIssueService } from "@/services/quality";
import type { QualityIssue, QualityIssueStatus } from "@/services/quality/types";
import { qualityIssueFacetsQuery, qualityIssuesQuery } from "../queries";

const severityOptions = ["critical", "high", "medium", "low", "info"].map((v) => ({ label: titleCase(v), value: v }));
const typeOptions = ["code-smell", "bug", "vulnerability", "duplication", "complexity", "dead-code"].map((v) => ({
  label: titleCase(v.replace("-", " ")),
  value: v,
}));
const statusOptions: { label: string; value: QualityIssueStatus }[] = [
  { label: "Open", value: "open" },
  { label: "Confirmed", value: "confirmed" },
  { label: "In Progress", value: "in-progress" },
  { label: "Resolved", value: "resolved" },
  { label: "Won't Fix", value: "wont-fix" },
  { label: "False Positive", value: "false-positive" },
];

const statusTone: Record<QualityIssueStatus, "critical" | "high" | "medium" | "success" | "muted" | "info"> = {
  open: "critical",
  confirmed: "high",
  "in-progress": "medium",
  resolved: "success",
  "wont-fix": "muted",
  "false-positive": "muted",
};

const ruleGuidance: Record<string, string> = {
  S3776: "Break the function into smaller, single-purpose functions and reduce nested branching to lower cognitive load.",
  S1192: "Extract the repeated literal into a named constant shared across call sites.",
  S107: "Group related parameters into a configuration object or split the function into smaller collaborators.",
  S1128: "Remove the unused import to keep the module surface minimal and avoid stale references.",
  S5443: "Redact or hash sensitive fields before logging, and route sensitive data through the secrets pipeline.",
  S2589: "Simplify the boolean expression so each branch is reachable and reflects real business logic.",
  S1854: "Remove the dead store or use the value; verify no side effects are lost in doing so.",
  S125: "Delete commented-out code — rely on version control history instead.",
  S3358: "Flatten nested ternaries into explicit if/else statements or a lookup table.",
  S4144: "Extract the shared implementation into a single reusable function.",
  S2245: "Use a cryptographically secure random generator (crypto.randomUUID / crypto.getRandomValues) for security-sensitive values.",
  S1481: "Remove the unused local variable.",
};

export function QualityIssuesPage() {
  const client = useQueryClient();
  const [open, setOpen] = useState<QualityIssue | null>(null);
  const [assigneeInput, setAssigneeInput] = useState("");
  const { params, search, filters, sorting, pagination } = useQueryParams({
    initialFilters: { severity: "all", status: "all", ruleType: "all" },
    defaultSortBy: "detectedAt",
    defaultSortDir: "desc",
    pageSize: 15,
  });

  const query = useQuery(qualityIssuesQuery(params));
  const facets = useQuery(qualityIssueFacetsQuery());
  const queryKey = ["quality", "issues", params];
  const [selected, setSelected] = useState<string[]>([]);

  const invalidate = () => client.invalidateQueries({ queryKey: ["quality", "issues"] });

  async function bulkStatus(status: QualityIssueStatus) {
    try {
      await qualityIssueService.updateStatus(selected, status);
      toast.success(`${selected.length} issue(s) marked ${titleCase(status)}.`);
      setSelected([]);
      invalidate();
    } catch {
      toast.error("Could not update issue status.");
    }
  }

  async function bulkAssign() {
    if (!assigneeInput.trim()) {
      toast.error("Enter an assignee name first.");
      return;
    }
    try {
      await qualityIssueService.assign(selected, assigneeInput.trim());
      toast.success(`${selected.length} issue(s) assigned to ${assigneeInput.trim()}.`);
      setSelected([]);
      setAssigneeInput("");
      invalidate();
    } catch {
      toast.error("Could not assign issues.");
    }
  }

  async function exportCsv() {
    const blob = await qualityIssueService.export(params, "csv");
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "quality-issues.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Issue export downloaded.");
  }

  const columns = useMemo<DataGridColumn<QualityIssue>[]>(
    () => [
      {
        id: "rule",
        header: "Rule",
        sortKey: "rule",
        cell: (row) => (
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] text-muted-foreground">{row.rule}</span>
              <SeverityBadge severity={row.severity} />
            </div>
            <p className="mt-0.5 truncate text-[13px] font-medium text-foreground">{row.message}</p>
          </div>
        ),
      },
      {
        id: "type",
        header: "Type",
        sortKey: "ruleType",
        hideBelow: "md",
        cell: (row) => <span className="text-xs capitalize text-muted-foreground">{row.ruleType.replace("-", " ")}</span>,
      },
      {
        id: "location",
        header: "File : Line",
        hideBelow: "lg",
        cell: (row) => (
          <span className="font-mono text-[11px] text-muted-foreground">
            {row.file}:{row.line}
          </span>
        ),
      },
      {
        id: "project",
        header: "Project",
        sortKey: "project",
        hideBelow: "xl",
        cell: (row) => <span className="text-xs text-muted-foreground">{row.project}</span>,
      },
      {
        id: "effort",
        header: "Effort",
        align: "right",
        hideBelow: "lg",
        cell: (row) => <span className="font-mono text-xs tabular-nums">{row.effortMinutes}m</span>,
      },
      {
        id: "status",
        header: "Status",
        sortKey: "status",
        cell: (row) => <ToneBadge tone={statusTone[row.status]}>{titleCase(row.status)}</ToneBadge>,
      },
      {
        id: "assignee",
        header: "Assignee",
        hideBelow: "xl",
        cell: (row) => <span className="text-xs text-muted-foreground">{row.assignee ?? "Unassigned"}</span>,
      },
    ],
    [],
  );

  return (
    <ManagementLayout
      title="Quality issues"
      description="Portfolio-wide static analysis findings with triage, ownership and remediation guidance."
    >
      <DataGrid
        columns={columns}
        rows={query.data?.items}
        rowKey={(row) => row.id}
        isLoading={query.isLoading}
        isFetching={query.isFetching}
        isError={query.isError}
        onRetry={() => query.refetch()}
        emptyTitle="No issues match the current filters"
        emptyDescription="Adjust severity, type, status or search to widen the result set."
        search={search.term}
        onSearchChange={search.setTerm}
        searchPlaceholder="Search rule, message, file, project…"
        toolbar={
          <FilterBar
            items={[
              {
                id: "severity",
                label: "Severity",
                value: String(filters.filters.severity),
                options: facets.data?.severities.map((s) => ({ label: `${titleCase(s.value)} (${s.count})`, value: s.value })) ?? severityOptions,
                onChange: (v) => filters.setFilter("severity", v),
              },
              { id: "ruleType", label: "Type", value: String(filters.filters.ruleType), options: typeOptions, onChange: (v) => filters.setFilter("ruleType", v) },
              {
                id: "status",
                label: "Status",
                value: String(filters.filters.status),
                options: facets.data?.statuses.map((s) => ({ label: `${titleCase(s.value)} (${s.count})`, value: s.value })) ?? statusOptions,
                onChange: (v) => filters.setFilter("status", v),
              },
            ]}
            onReset={filters.reset}
          />
        }
        selectable
        selected={selected}
        onSelectedChange={setSelected}
        bulkActions={(ids) => (
          <>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-7 text-xs">
                  Set status
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {statusOptions.map((s) => (
                  <DropdownMenuItem key={s.value} onSelect={() => bulkStatus(s.value)}>
                    {s.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <div className="flex items-center gap-1">
              <Input
                value={assigneeInput}
                onChange={(e) => setAssigneeInput(e.target.value)}
                placeholder="Assignee name"
                className="h-7 w-36 text-xs"
                aria-label="Assignee name"
              />
              <Button variant="outline" size="sm" className="h-7 text-xs" onClick={bulkAssign}>
                <UserPlus className="size-3.5" /> Assign
              </Button>
            </div>
            <Button variant="outline" size="sm" className="h-7 text-xs" onClick={exportCsv}>
              <Download className="size-3.5" /> Export ({ids.length})
            </Button>
          </>
        )}
        onExportCsv={exportCsv}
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
        title={open?.rule ?? ""}
        description={open?.message}
        width={480}
      >
        {open && (
          <div className="space-y-4">
            <PropertyPanel
              columns={2}
              rows={[
                { label: "Severity", value: <SeverityBadge severity={open.severity} /> },
                { label: "Status", value: <ToneBadge tone={statusTone[open.status]}>{titleCase(open.status)}</ToneBadge> },
                { label: "Type", value: titleCase(open.ruleType.replace("-", " ")) },
                { label: "Project", value: open.project },
                { label: "Location", value: `${open.file}:${open.line}` },
                { label: "Effort", value: `${open.effortMinutes} minutes` },
                { label: "Assignee", value: open.assignee ?? "Unassigned" },
                { label: "Detected", value: formatDateTime(open.detectedAt) },
                { label: "Updated", value: relativeTime(open.updatedAt) },
              ]}
            />
            <div>
              <h3 className="mb-1 text-sm font-semibold">Rule description</h3>
              <p className="text-xs text-muted-foreground">{open.message}</p>
            </div>
            <div>
              <h3 className="mb-1 text-sm font-semibold">Code location</h3>
              <p className="rounded-md border border-border bg-muted px-3 py-2 font-mono text-xs text-foreground">
                {open.file}
                <span className="text-muted-foreground">:{open.line}</span>
              </p>
            </div>
            <div>
              <h3 className="mb-1 text-sm font-semibold">Remediation guidance</h3>
              <p className="text-xs text-muted-foreground">
                {ruleGuidance[open.rule] ?? "Review the flagged location against the rule's static-analysis documentation and apply the recommended refactor."}
              </p>
            </div>
            {open.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {open.tags.map((t) => (
                  <ToneBadge key={t} tone="muted">
                    {t}
                  </ToneBadge>
                ))}
              </div>
            )}
          </div>
        )}
      </Drawer>
    </ManagementLayout>
  );
}
