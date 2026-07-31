import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useBlocker } from "@tanstack/react-router";
import { Loader2, Mail, RotateCcw, Send, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmationDialog, DataGrid, PageState, ToneBadge, type DataGridColumn } from "@/shared/components";
import { Permission } from "@/shared/enums";
import { formatDate, relativeTime, titleCase } from "@/shared/utils/format";
import { invitationService } from "@/services/team";
import type { PendingInvitation } from "@/services/team/types";
import { invitationsQuery, teamGroupsQuery } from "../queries";
import { roleOptions } from "../member-status";

const inviteSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  role: z.string().min(1, "Select a role."),
  teamIds: z.array(z.string()),
});
type InviteFormValues = z.infer<typeof inviteSchema>;

function InviteForm({ onInvited }: { onInvited: () => void }) {
  const groups = useQuery(teamGroupsQuery());
  const form = useForm<InviteFormValues>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { email: "", role: "developer", teamIds: [] },
    mode: "onBlur",
  });
  const { isDirty, isSubmitting } = form.formState;

  useBlocker({
    shouldBlockFn: () => isDirty && !isSubmitting,
    enableBeforeUnload: () => isDirty,
    withResolver: false,
  });

  const invite = useMutation({
    mutationFn: (values: InviteFormValues) => invitationService.invite(values as never),
    onSuccess: () => {
      toast.success("Invitation sent");
      form.reset({ email: "", role: "developer", teamIds: [] });
      onInvited();
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Failed to send invitation"),
  });

  const teamIds = form.watch("teamIds");

  return (
    <form
      className="panel space-y-4 p-4"
      onSubmit={form.handleSubmit((values) => invite.mutateAsync(values))}
      noValidate
    >
      <p className="text-sm font-semibold text-foreground">Invite a member</p>
      <div className="space-y-1.5">
        <Label htmlFor="invite-email" className="text-xs">
          Email
        </Label>
        <Input id="invite-email" type="email" placeholder="name@company.com" {...form.register("email")} />
        {form.formState.errors.email && (
          <p className="text-xs text-critical">{form.formState.errors.email.message}</p>
        )}
      </div>
      <div className="space-y-1.5">
        <Label className="text-xs">Role</Label>
        <Select value={form.watch("role")} onValueChange={(v) => form.setValue("role", v, { shouldDirty: true })}>
          <SelectTrigger className="h-9 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {roleOptions.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label className="text-xs">Teams</Label>
        <div className="space-y-1.5 rounded-md border border-border p-2">
          {(groups.data ?? []).map((g) => (
            <label key={g.id} className="flex items-center gap-2 text-xs">
              <Checkbox
                checked={teamIds.includes(g.id)}
                onCheckedChange={(checked) =>
                  form.setValue(
                    "teamIds",
                    checked ? [...teamIds, g.id] : teamIds.filter((id) => id !== g.id),
                    { shouldDirty: true },
                  )
                }
              />
              {g.name}
            </label>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-2 border-t border-border pt-3">
        <Button type="submit" size="sm" disabled={isSubmitting || !isDirty}>
          {isSubmitting ? <Loader2 className="size-3.5 animate-spin" /> : <Send className="size-3.5" />}
          Send invite
        </Button>
        <Button type="button" size="sm" variant="outline" disabled={!isDirty} onClick={() => form.reset()}>
          <RotateCcw className="size-3.5" /> Reset
        </Button>
        {isDirty && <span className="text-xs text-muted-foreground">Unsaved changes</span>}
      </div>
    </form>
  );
}

export function InvitationsPage() {
  const queryClient = useQueryClient();
  const query = useQuery(invitationsQuery());
  const [selected, setSelected] = useState<string[]>([]);

  const [revokeTarget, setRevokeTarget] = useState<PendingInvitation | null>(null);
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["team", "invitations"] });

  const resend = useMutation({
    mutationFn: (id: string) => invitationService.resend(id),
    onSuccess: () => {
      toast.success("Invitation resent");
      invalidate();
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Failed to resend invitation"),
  });

  const revoke = useMutation({
    mutationFn: (id: string) => invitationService.revoke(id),
    onSuccess: () => {
      toast.success("Invitation revoked");
      invalidate();
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Failed to revoke invitation"),
  });

  const bulkRevoke = useMutation({
    mutationFn: (ids: string[]) => invitationService.bulkRevoke(ids),
    onSuccess: () => {
      toast.success("Invitations revoked");
      setSelected([]);
      invalidate();
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Failed to revoke invitations"),
  });

  const columns = useMemo<DataGridColumn<PendingInvitation>[]>(
    () => [
      { id: "email", header: "Email", cell: (row) => <span className="font-mono text-xs">{row.email}</span> },
      { id: "role", header: "Role", cell: (row) => <ToneBadge tone="muted">{titleCase(row.role)}</ToneBadge> },
      {
        id: "teams",
        header: "Teams",
        hideBelow: "md",
        cell: (row) => <span className="text-xs text-muted-foreground">{row.teamNames.join(", ") || "—"}</span>,
      },
      {
        id: "status",
        header: "Status",
        cell: (row) => <ToneBadge tone={row.status === "pending" ? "info" : "critical"}>{titleCase(row.status)}</ToneBadge>,
      },
      { id: "invitedBy", header: "Invited by", hideBelow: "lg", cell: (row) => <span className="text-xs">{row.invitedBy}</span> },
      {
        id: "expires",
        header: "Expires",
        align: "right",
        cell: (row) => <span className="text-xs text-muted-foreground">{formatDate(row.expiresAt)}</span>,
      },
    ],
    [],
  );

  return (
    <PageState permission={Permission.TeamManage} isLoading={false} isError={false} skeleton="spinner">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <DataGrid
          columns={columns}
          rows={query.data}
          rowKey={(row) => row.id}
          isLoading={query.isLoading}
          isError={query.isError}
          onRetry={() => query.refetch()}
          emptyTitle="No pending invitations"
          emptyDescription="Invite a teammate using the form to get started."
          selectable
          selected={selected}
          onSelectedChange={setSelected}
          bulkActions={(ids) => (
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-xs text-critical hover:text-critical"
              onClick={() => bulkRevoke.mutate(ids)}
            >
              <Trash2 className="size-3.5" /> Revoke selected
            </Button>
          )}
          rowActions={(row) => (
            <div className="flex justify-end gap-1">
              <Button
                size="icon"
                variant="ghost"
                className="size-7"
                aria-label="Resend invitation"
                onClick={() => resend.mutate(row.id)}
              >
                <Mail className="size-3.5" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="size-7 text-critical hover:text-critical"
                aria-label="Revoke invitation"
                onClick={() => setRevokeTarget(row)}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          )}
        />
        <InviteForm onInvited={invalidate} />
      </div>
      <ConfirmationDialog
        open={revokeTarget !== null}
        onOpenChange={(open) => !open && setRevokeTarget(null)}
        title="Revoke invitation?"
        description={`${revokeTarget?.email ?? "This invitation"} will no longer be able to join the workspace.`}
        confirmLabel="Revoke invitation"
        destructive
        onConfirm={() => {
          if (revokeTarget) revoke.mutate(revokeTarget.id);
          setRevokeTarget(null);
        }}
      />
    </PageState>
  );
}
