import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { z } from "zod";
import { CheckCircle2, ShieldOff, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  DataGrid,
  Drawer,
  FilterBar,
  FormShell,
  PropertyPanel,
  SeverityBadge,
  ToneBadge,
  type DataGridColumn,
} from "@/shared/components";
import { ManagementLayout } from "@/shared/layouts";
import { useQueryParams } from "@/shared/hooks";
import { formatDateTime, relativeTime, titleCase } from "@/shared/utils/format";
import { ApprovalStatus } from "@/shared/enums";
import type { SecurityException } from "@/services/security/types";
import { exceptionService } from "@/services/security";
import { exceptionsQuery } from "../queries";

const statusOptions = Object.values(ApprovalStatus).map((v) => ({ label: titleCase(v), value: v }));
const severityOptions = ["critical", "high", "medium", "low", "info"].map((v) => ({ label: titleCase(v), value: v }));

const approvalTone: Record<string, "success" | "critical" | "medium" | "muted"> = {
  approved: "success",
  rejected: "critical",
  pending: "medium",
  expired: "muted",
  draft: "muted",
};

const requestSchema = z.object({
  findingKey: z.string().min(2, "Finding key is required"),
  title: z.string().min(4, "Title is required"),
  reason: z.string().min(4, "Reason is required"),
  justification: z.string().min(10, "Provide a detailed justification"),
  requestedBy: z.string().min(2, "Requester name is required"),
  approver: z.string().min(2, "Approver is required"),
  expiresAt: z.string().min(1, "Select an expiry date"),
  compensatingControls: z.string().optional(),
});

export function ExceptionsPage() {
  const client = useQueryClient();
  const [open, setOpen] = useState<SecurityException | null>(null);
  const [requesting, setRequesting] = useState(false);
  const { params, search, filters, sorting, pagination } = useQueryParams({
    initialFilters: { status: "all", severity: "all" },
    defaultSortBy: "expiresAt",
    defaultSortDir: "asc",
    pageSize: 12,
  });

  const query = useQuery(exceptionsQuery(params));
  const queryKey = ["security", "exceptions", params];

  function decide(exception: SecurityException, status: "approved" | "rejected") {
    exceptionService
      .decide(exception.id, status)
      .then((updated) => {
        client.setQueryData<typeof query.data>(queryKey, (prev) =>
          prev ? { ...prev, items: prev.items.map((e) => (e.id === updated.id ? updated : e)) } : prev,
        );
        if (open?.id === updated.id) setOpen(updated);
        toast.success(`Exception ${status}.`);
      })
      .catch(() => toast.error("Could not update the exception."));
  }

  const columns = useMemo<DataGridColumn<SecurityException>[]>(
    () => [
      {
        id: "title",
        header: "Exception",
        cell: (row) => (
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium">{row.title}</p>
            <p className="truncate text-[11px] text-muted-foreground">{row.findingKey}</p>
          </div>
        ),
      },
      { id: "severity", header: "Severity", cell: (row) => <SeverityBadge severity={row.severity} /> },
      { id: "requestedBy", header: "Requested by", hideBelow: "md", cell: (row) => <span className="text-xs">{row.requestedBy}</span> },
      { id: "status", header: "Status", cell: (row) => <ToneBadge tone={approvalTone[row.status]}>{titleCase(row.status)}</ToneBadge> },
      {
        id: "expires",
        header: "Expires",
        align: "right",
        hideBelow: "lg",
        cell: (row) => (
          <span className={`text-xs ${new Date(row.expiresAt) < new Date() ? "text-critical" : "text-muted-foreground"}`}>
            {relativeTime(row.expiresAt)}
          </span>
        ),
      },
      {
        id: "actions",
        header: "",
        align: "right",
        cell: (row) =>
          row.status === "pending" ? (
            <div className="flex justify-end gap-1">
              <Button
                size="icon"
                variant="ghost"
                className="size-7 text-success"
                aria-label={`Approve ${row.title}`}
                onClick={(e) => {
                  e.stopPropagation();
                  decide(row, "approved");
                }}
              >
                <CheckCircle2 className="size-4" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="size-7 text-critical"
                aria-label={`Reject ${row.title}`}
                onClick={(e) => {
                  e.stopPropagation();
                  decide(row, "rejected");
                }}
              >
                <XCircle className="size-4" />
              </Button>
            </div>
          ) : null,
      },
    ],
    [query.data],
  );

  return (
    <ManagementLayout
      title="Risk Exceptions"
      description="Risk acceptance register with request, approval and expiry lifecycle."
      actions={
        <Button size="sm" onClick={() => setRequesting(true)}>
          <ShieldOff className="size-3.5" /> Request exception
        </Button>
      }
    >
      <DataGrid
        columns={columns}
        rows={query.data?.items}
        rowKey={(row) => row.id}
        isLoading={query.isLoading}
        isError={query.isError}
        onRetry={() => query.refetch()}
        emptyTitle="No exceptions match the current filters"
        search={search.term}
        onSearchChange={search.setTerm}
        searchPlaceholder="Search exceptions, findings, requesters…"
        toolbar={
          <FilterBar
            items={[
              { id: "status", label: "Status", value: String(filters.filters.status), options: statusOptions, onChange: (v) => filters.setFilter("status", v) },
              { id: "severity", label: "Severity", value: String(filters.filters.severity), options: severityOptions, onChange: (v) => filters.setFilter("severity", v) },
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
                { label: "Status", value: <ToneBadge tone={approvalTone[open.status]}>{titleCase(open.status)}</ToneBadge> },
                { label: "Requested by", value: open.requestedBy },
                { label: "Approver", value: open.approver },
                { label: "Expires", value: formatDateTime(open.expiresAt) },
              ]}
            />
            <div>
              <h3 className="mb-1 text-sm font-semibold">Reason</h3>
              <p className="text-xs text-muted-foreground">{open.reason}</p>
            </div>
            <div>
              <h3 className="mb-1 text-sm font-semibold">Justification</h3>
              <p className="text-xs text-muted-foreground">{open.justification}</p>
            </div>
            {open.compensatingControls.length > 0 && (
              <div>
                <h3 className="mb-1 text-sm font-semibold">Compensating controls</h3>
                <ul className="list-disc space-y-1 pl-4 text-xs text-muted-foreground">
                  {open.compensatingControls.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>
            )}
            {open.status === "pending" && (
              <div className="flex gap-2 border-t border-border pt-3">
                <Button size="sm" className="flex-1" onClick={() => decide(open, "approved")}>
                  <CheckCircle2 className="size-3.5" /> Approve
                </Button>
                <Button size="sm" variant="outline" className="flex-1 text-critical" onClick={() => decide(open, "rejected")}>
                  <XCircle className="size-3.5" /> Reject
                </Button>
              </div>
            )}
          </div>
        )}
      </Drawer>

      <Drawer
        open={requesting}
        onOpenChange={setRequesting}
        title="Request risk exception"
        description="Submit a time-bound exception with compensating controls for approval."
        width={520}
      >
        <FormShell
          schema={requestSchema}
          defaultValues={{
            findingKey: "",
            title: "",
            reason: "",
            justification: "",
            requestedBy: "",
            approver: "",
            expiresAt: "",
            compensatingControls: "",
          }}
          submitLabel="Submit request"
          successMessage="Exception request submitted."
          onCancel={() => setRequesting(false)}
          onSubmit={async (values) => {
            const created = await exceptionService.create({
              findingId: values.findingKey,
              findingKey: values.findingKey,
              title: values.title,
              severity: "medium",
              reason: values.reason,
              justification: values.justification,
              requestedBy: values.requestedBy,
              approver: values.approver,
              expiresAt: new Date(values.expiresAt).toISOString(),
              compensatingControls: values.compensatingControls
                ? values.compensatingControls.split(",").map((c) => c.trim()).filter(Boolean)
                : [],
            });
            client.setQueryData<typeof query.data>(queryKey, (prev) =>
              prev ? { ...prev, items: [created, ...prev.items], total: prev.total + 1 } : prev,
            );
            setRequesting(false);
          }}
        >
          {(form) => (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="findingKey">Finding key</Label>
                <Input id="findingKey" {...form.register("findingKey")} placeholder="e.g. SEC-1042" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="title">Title</Label>
                <Input id="title" {...form.register("title")} placeholder="Short summary of the exception" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reason">Reason</Label>
                <Input id="reason" {...form.register("reason")} placeholder="Why remediation cannot happen now" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="justification">Justification</Label>
                <Textarea id="justification" {...form.register("justification")} rows={3} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="requestedBy">Requested by</Label>
                  <Input id="requestedBy" {...form.register("requestedBy")} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="approver">Approver</Label>
                  <Input id="approver" {...form.register("approver")} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="expiresAt">Expires on</Label>
                <Input id="expiresAt" type="date" {...form.register("expiresAt")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="compensatingControls">Compensating controls (comma separated)</Label>
                <Input id="compensatingControls" {...form.register("compensatingControls")} />
              </div>
            </div>
          )}
        </FormShell>
      </Drawer>
    </ManagementLayout>
  );
}
