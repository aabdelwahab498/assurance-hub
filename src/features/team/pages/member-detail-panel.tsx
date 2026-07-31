import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Ban, CheckCircle2, Trash2, UserCog } from "lucide-react";
import {
  ActionButton,
  AttachmentUploader,
  CommentThread,
  InspectorPanel,
  PageState,
  PropertyPanel,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Timeline,
  ToneBadge,
} from "@/shared/components";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Permission, type UserRole } from "@/shared/enums";
import { formatDate, relativeTime, titleCase } from "@/shared/utils/format";
import { teamMemberService } from "@/services/team";
import type { TeamMember } from "@/services/team/types";
import { memberActivityQuery, memberAttachmentsQuery, memberCommentsQuery } from "../queries";
import { memberStatusTone, roleOptions } from "../member-status";

export function MemberDetailPanel({ member, onClose }: { member: TeamMember; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState("profile");

  const activity = useQuery(memberActivityQuery(member.id));
  const comments = useQuery(memberCommentsQuery(member.id));
  const attachments = useQuery(memberAttachmentsQuery(member.id));

  const invalidateMembers = () => queryClient.invalidateQueries({ queryKey: ["team", "members"] });

  const roleMutation = useMutation({
    mutationFn: (role: UserRole) => teamMemberService.updateRole([member.id], role),
    onMutate: async (role) => {
      await queryClient.cancelQueries({ queryKey: ["team", "members"] });
      const snapshot = queryClient.getQueriesData<{ items: TeamMember[] }>({ queryKey: ["team", "members"] });
      queryClient.setQueriesData<{ items: TeamMember[] } | undefined>({ queryKey: ["team", "members"] }, (old) =>
        old ? { ...old, items: old.items.map((m) => (m.id === member.id ? { ...m, role } : m)) } : old,
      );
      return { snapshot };
    },
    onError: (error, _role, context) => {
      context?.snapshot.forEach(([queryKey, data]) => queryClient.setQueryData(queryKey, data));
      toast.error(error instanceof Error ? error.message : "Failed to update role");
    },
    onSuccess: () => toast.success("Role updated"),
    onSettled: invalidateMembers,
  });

  const statusMutation = useMutation({
    mutationFn: (status: TeamMember["status"]) => teamMemberService.setStatus([member.id], status),
    onSuccess: () => {
      toast.success("Status updated");
      invalidateMembers();
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Failed to update status"),
  });

  const commentMutation = useMutation({
    mutationFn: (body: string) => teamMemberService.addComment(member.id, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["team", "members", member.id, "comments"] }),
  });

  const resolveMutation = useMutation({
    mutationFn: ({ commentId, resolved }: { commentId: string; resolved: boolean }) =>
      teamMemberService.resolveComment(member.id, commentId, resolved),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["team", "members", member.id, "comments"] }),
  });

  const uploadMutation = useMutation({
    mutationFn: (files: File[]) =>
      Promise.all(
        files.map((file) =>
          teamMemberService.addAttachment(member.id, {
            fileName: file.name,
            sizeBytes: file.size,
            contentType: file.type || "application/octet-stream",
          }),
        ),
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["team", "members", member.id, "attachments"] }),
  });

  const removeAttachmentMutation = useMutation({
    mutationFn: (attachmentId: string) => teamMemberService.removeAttachment(member.id, attachmentId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["team", "members", member.id, "attachments"] }),
  });

  return (
    <InspectorPanel
      title={member.name}
      subtitle={member.email}
      onClose={onClose}
      actions={
        <div className="flex items-center gap-1.5">
          {member.status === "suspended" ? (
            <ActionButton
              size="sm"
              variant="outline"
              className="h-7 text-xs"
              permission={Permission.TeamManage}
              onAction={() => statusMutation.mutateAsync("active")}
              successMessage="Member reactivated"
            >
              <CheckCircle2 className="size-3.5" /> Reactivate
            </ActionButton>
          ) : (
            <ActionButton
              size="sm"
              variant="outline"
              className="h-7 text-xs"
              permission={Permission.TeamManage}
              confirm={{
                title: "Suspend member?",
                description: `${member.name} will lose access immediately.`,
                actionLabel: "Suspend",
                destructive: true,
              }}
              onAction={() => statusMutation.mutateAsync("suspended")}
              successMessage="Member suspended"
            >
              <Ban className="size-3.5" /> Suspend
            </ActionButton>
          )}
          <ActionButton
            size="sm"
            variant="ghost"
            className="h-7 text-xs text-critical hover:text-critical"
            permission={Permission.TeamManage}
            confirm={{
              title: "Remove member?",
              description: `${member.name} will lose access to every workspace. This cannot be undone.`,
              actionLabel: "Remove",
              destructive: true,
            }}
            onAction={async () => {
              await teamMemberService.remove([member.id]);
              onClose();
            }}
            successMessage="Member removed"
          >
            <Trash2 className="size-3.5" /> Remove
          </ActionButton>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <ToneBadge tone={memberStatusTone[member.status]}>{titleCase(member.status)}</ToneBadge>
          <ToneBadge tone="muted" icon={<UserCog className="size-3" />}>
            {titleCase(member.role)}
          </ToneBadge>
        </div>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="activity">Activity</TabsTrigger>
            <TabsTrigger value="comments">Comments</TabsTrigger>
            <TabsTrigger value="files">Files</TabsTrigger>
          </TabsList>

          <TabsContent value="profile" className="space-y-4 pt-3">
            <PropertyPanel
              columns={2}
              rows={[
                { label: "Title", value: member.title ?? "—" },
                { label: "Joined", value: formatDate(member.createdAt) },
                { label: "Last active", value: member.lastActiveAt ? relativeTime(member.lastActiveAt) : "Never" },
                { label: "ID", value: member.id },
              ]}
            />

            <div className="space-y-1.5">
              <Label className="text-xs">Role</Label>
              <Select
                value={member.role}
                onValueChange={(v) => roleMutation.mutate(v as UserRole)}
                disabled={roleMutation.isPending}
              >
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

            <div>
              <p className="mb-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                Teams
              </p>
              <div className="flex flex-wrap gap-1.5">
                {member.teamNames.length ? (
                  member.teamNames.map((t) => (
                    <ToneBadge key={t} tone="muted">
                      {t}
                    </ToneBadge>
                  ))
                ) : (
                  <span className="text-xs text-muted-foreground">Not assigned to any team.</span>
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="activity" className="pt-3">
            <PageState
              isLoading={activity.isLoading}
              isError={activity.isError}
              onRetry={() => activity.refetch()}
              isEmpty={!activity.isLoading && (activity.data?.length ?? 0) === 0}
              skeleton="spinner"
              emptyTitle="No activity recorded"
            >
              <Timeline
                items={(activity.data ?? []).map((entry) => ({
                  id: entry.id,
                  title: entry.action,
                  description: entry.detail,
                  timestamp: entry.createdAt,
                  tone: "info",
                }))}
              />
            </PageState>
          </TabsContent>

          <TabsContent value="comments" className="pt-3">
            <PageState isLoading={comments.isLoading} isError={comments.isError} onRetry={() => comments.refetch()} skeleton="spinner">
              <CommentThread
                comments={comments.data ?? []}
                currentUserName="You"
                onSubmit={async (body) => {
                  await commentMutation.mutateAsync(body);
                }}
                onResolve={(id, resolved) => resolveMutation.mutate({ commentId: id, resolved })}
              />
            </PageState>
          </TabsContent>

          <TabsContent value="files" className="pt-3">
            <PageState isLoading={attachments.isLoading} isError={attachments.isError} onRetry={() => attachments.refetch()} skeleton="spinner">
              <AttachmentUploader
                attachments={attachments.data ?? []}
                onUpload={async (files) => {
                  await uploadMutation.mutateAsync(files);
                }}
                onRemove={(id) => removeAttachmentMutation.mutate(id)}
              />
            </PageState>
          </TabsContent>
        </Tabs>
      </div>
    </InspectorPanel>
  );
}
