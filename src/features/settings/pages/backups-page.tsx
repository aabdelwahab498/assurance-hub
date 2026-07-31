import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Download, History, RotateCcw } from "lucide-react";
import { ActionButton, PageState, ToneBadge } from "@/shared/components";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Permission } from "@/shared/enums";
import { formatBytes, formatDate } from "@/shared/utils/format";
import { downloadBlob, toCsvBlob } from "@/shared/utils/file";
import type { TokenTone } from "@/shared/utils/mappings";
import { backupService } from "@/services/platform-settings";
import type { BackupRecord, BackupStatus } from "@/services/platform-settings";
import { backupsQuery } from "../queries";

const statusTone: Record<BackupStatus, TokenTone> = {
  queued: "medium",
  running: "info",
  completed: "success",
  failed: "critical",
};

function statusLabel(status: BackupStatus) {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function BackupRow({ backup }: { backup: BackupRecord }) {
  const queryClient = useQueryClient();

  const restore = useMutation({
    mutationFn: () => backupService.restore(backup.id),
    onSuccess: () => toast.success(`Restore from "${backup.label}" completed`),
    onError: (error) => toast.error(error instanceof Error ? error.message : "Failed to restore backup"),
    onSettled: () => queryClient.invalidateQueries({ queryKey: backupsQuery().queryKey }),
  });

  const download = () => {
    downloadBlob(
      toCsvBlob(
        [
          {
            label: backup.label,
            status: backup.status,
            sizeBytes: backup.sizeBytes ?? "",
            createdAt: backup.createdAt,
            completedAt: backup.completedAt ?? "",
            triggeredBy: backup.triggeredBy,
          },
        ],
        [
          { key: "label", header: "Label" },
          { key: "status", header: "Status" },
          { key: "sizeBytes", header: "Size (bytes)" },
          { key: "createdAt", header: "Created" },
          { key: "completedAt", header: "Completed" },
          { key: "triggeredBy", header: "Triggered by" },
        ],
      ),
      `${backup.label.replace(/\s+/g, "-").toLowerCase()}-manifest.csv`,
    );
    toast.success("Backup manifest downloaded");
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-3 last:border-0">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-foreground">{backup.label}</p>
          <ToneBadge tone={statusTone[backup.status]}>{statusLabel(backup.status)}</ToneBadge>
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Triggered by {backup.triggeredBy} · Created {formatDate(backup.createdAt)}
          {backup.completedAt ? ` · Completed ${formatDate(backup.completedAt)}` : ""}
          {backup.sizeBytes ? ` · ${formatBytes(backup.sizeBytes)}` : ""}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={backup.status !== "completed"}
          onClick={download}
        >
          <Download className="size-3.5" /> Download
        </Button>
        <ActionButton
          size="sm"
          variant="outline"
          permission={Permission.SettingsManage}
          disabled={backup.status !== "completed"}
          onAction={() => restore.mutateAsync()}
          confirm={{
            title: `Restore from "${backup.label}"?`,
            description: "This overwrites current workspace data with the contents of this backup. This action cannot be undone.",
            actionLabel: "Restore",
            destructive: true,
          }}
        >
          <RotateCcw className="size-3.5" /> Restore
        </ActionButton>
      </div>
    </div>
  );
}

export function BackupsPage() {
  const query = useQuery(backupsQuery());
  const queryClient = useQueryClient();
  const [label, setLabel] = useState("");

  const create = useMutation({
    mutationFn: (value: string) => backupService.create(value),
    onSuccess: (backup) => {
      queryClient.setQueryData<BackupRecord[]>(backupsQuery().queryKey, (current) => [backup, ...(current ?? [])]);
      setLabel("");
      toast.success(`Backup "${backup.label}" queued`);
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Failed to queue backup"),
  });

  return (
    <div className="space-y-4">
      <div className="panel flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-[220px] flex-1 space-y-1.5">
          <label htmlFor="backup-label" className="text-xs font-medium text-foreground">
            Backup label
          </label>
          <Input
            id="backup-label"
            placeholder="e.g. Pre-migration snapshot"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />
        </div>
        <ActionButton
          permission={Permission.SettingsManage}
          disabled={!label.trim()}
          onAction={() => create.mutateAsync(label.trim())}
        >
          <History className="size-3.5" /> Create backup
        </ActionButton>
      </div>

      <PageState
        isLoading={query.isLoading}
        isError={query.isError}
        error={query.error}
        onRetry={() => query.refetch()}
        isEmpty={!query.data || query.data.length === 0}
        permission={Permission.SettingsManage}
        emptyTitle="No backups yet"
        emptyDescription="Create your first backup to protect workspace configuration and data."
        skeleton="rows"
      >
        <div className="panel divide-y divide-border p-4">
          {query.data?.map((backup) => <BackupRow key={backup.id} backup={backup} />)}
        </div>
      </PageState>
    </div>
  );
}
