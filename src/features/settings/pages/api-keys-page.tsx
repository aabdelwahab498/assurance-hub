import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Copy, KeyRound, Plus, RotateCw, ShieldOff } from "lucide-react";
import { ActionButton, PageState, ToneBadge } from "@/shared/components";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Permission } from "@/shared/enums";
import { formatDate, relativeTime } from "@/shared/utils/format";
import { apiKeyService } from "@/services/platform-settings";
import type { ApiKey } from "@/services/platform-settings";
import { apiKeysQuery } from "../queries";

const availableScopes = [
  "report:read",
  "report:export",
  "execution:run",
  "project:read",
  "project:write",
  "security:read",
];

export function ApiKeysPage() {
  const query = useQuery(apiKeysQuery());
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [scopes, setScopes] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const [reveal, setReveal] = useState<{ name: string; secret: string } | null>(null);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: apiKeysQuery().queryKey });

  const toggleScope = (scope: string) =>
    setScopes((prev) => (prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope]));

  const resetCreateForm = () => {
    setName("");
    setScopes([]);
  };

  const submitCreate = async () => {
    if (!name.trim() || scopes.length === 0) {
      toast.error("Provide a name and at least one scope");
      return;
    }
    setCreating(true);
    try {
      const { key, secret } = await apiKeyService.create({ name: name.trim(), scopes });
      await invalidate();
      setCreateOpen(false);
      resetCreateForm();
      setReveal({ name: key.name, secret });
      toast.success("API key created");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create API key");
    } finally {
      setCreating(false);
    }
  };

  const copySecret = async () => {
    if (!reveal) return;
    await navigator.clipboard.writeText(reveal.secret);
    toast.success("Secret copied to clipboard");
  };

  return (
    <PageState
      isLoading={query.isLoading}
      isError={query.isError}
      error={query.error}
      onRetry={() => query.refetch()}
      isEmpty={false}
      permission={Permission.SettingsManage}
      skeleton="rows"
    >
      <div className="panel overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-border p-3">
          <p className="text-sm font-medium text-foreground">API keys</p>
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="size-3.5" /> Create API key
          </Button>
        </div>
        {!query.data || query.data.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            No API keys yet. Create one to authenticate external integrations.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Key</TableHead>
                  <TableHead>Scopes</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Last used</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {query.data.map((key: ApiKey) => (
                  <TableRow key={key.id}>
                    <TableCell className="font-medium text-foreground">{key.name}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{key.prefix}••••••••</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {key.scopes.map((s) => (
                          <ToneBadge key={s} tone="muted" className="normal-case">
                            {s}
                          </ToneBadge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{formatDate(key.createdAt)}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {key.lastUsedAt ? relativeTime(key.lastUsedAt) : "Never"}
                    </TableCell>
                    <TableCell>
                      <ToneBadge tone={key.revoked ? "critical" : "success"}>
                        {key.revoked ? "Revoked" : "Active"}
                      </ToneBadge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1.5">
                        <ActionButton
                          size="sm"
                          variant="outline"
                          disabled={key.revoked}
                          permission={Permission.SettingsManage}
                          confirm={{
                            title: `Rotate "${key.name}"?`,
                            description: "The previous secret will stop working immediately.",
                            actionLabel: "Rotate",
                          }}
                          onAction={async () => {
                            const { key: rotated, secret } = await apiKeyService.rotate(key.id);
                            await invalidate();
                            setReveal({ name: rotated.name, secret });
                          }}
                        >
                          <RotateCw className="size-3.5" /> Rotate
                        </ActionButton>
                        <ActionButton
                          size="sm"
                          variant="outline"
                          disabled={key.revoked}
                          className="text-critical hover:text-critical"
                          permission={Permission.SettingsManage}
                          confirm={{
                            title: `Revoke "${key.name}"?`,
                            description: "Any system using this key will lose access immediately.",
                            actionLabel: "Revoke",
                            destructive: true,
                          }}
                          onAction={async () => {
                            await apiKeyService.revoke(key.id);
                            await invalidate();
                          }}
                          successMessage="API key revoked"
                        >
                          <ShieldOff className="size-3.5" /> Revoke
                        </ActionButton>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <Dialog open={createOpen} onOpenChange={(open) => { setCreateOpen(open); if (!open) resetCreateForm(); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create API key</DialogTitle>
            <DialogDescription>Grant only the scopes the integration requires.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="key-name">Name</Label>
              <Input id="key-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. CI Pipeline" />
            </div>
            <div className="space-y-1.5">
              <Label>Scopes</Label>
              <div className="grid grid-cols-2 gap-2">
                {availableScopes.map((scope) => (
                  <label key={scope} className="flex items-center gap-2 text-sm">
                    <Checkbox checked={scopes.includes(scope)} onCheckedChange={() => toggleScope(scope)} />
                    {scope}
                  </label>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)} disabled={creating}>
              Cancel
            </Button>
            <Button onClick={() => void submitCreate()} disabled={creating} aria-busy={creating}>
              <KeyRound className="size-3.5" /> Create key
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!reveal} onOpenChange={(open) => !open && setReveal(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Save your new secret</DialogTitle>
            <DialogDescription>
              This is the only time "{reveal?.name}"'s secret will be shown. Store it securely.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-2 rounded-md border border-border bg-muted p-3 font-mono text-xs">
            <span className="min-w-0 flex-1 break-all">{reveal?.secret}</span>
            <Button size="icon" variant="outline" className="size-7 shrink-0" onClick={() => void copySecret()}>
              <Copy className="size-3.5" />
            </Button>
          </div>
          <DialogFooter>
            <Button onClick={() => setReveal(null)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageState>
  );
}
