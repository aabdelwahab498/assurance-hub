import { useState } from "react";
import { Eye, EyeOff, KeyRound, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { EnvironmentVariable } from "@/services/automation/types";

export function VariableEditor({
  variables,
  onChange,
}: {
  variables: EnvironmentVariable[];
  onChange: (variables: EnvironmentVariable[]) => void;
}) {
  const [revealed, setRevealed] = useState<string[]>([]);
  const [draft, setDraft] = useState({ key: "", value: "", secret: false });

  const update = (id: string, patch: Partial<EnvironmentVariable>) =>
    onChange(variables.map((v) => (v.id === id ? { ...v, ...patch } : v)));

  const add = () => {
    if (!draft.key.trim()) return;
    onChange([
      ...variables,
      {
        id: `var-${Date.now()}`,
        key: draft.key.trim().toUpperCase(),
        value: draft.value,
        secret: draft.secret,
        scope: "global",
      },
    ]);
    setDraft({ key: "", value: "", secret: false });
  };

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-lg border border-border">
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto_auto] gap-2 border-b border-border bg-muted/40 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
          <span>Key</span>
          <span>Value</span>
          <span className="hidden sm:block">Scope</span>
          <span className="sr-only">Actions</span>
        </div>
        {variables.length === 0 && (
          <p className="px-3 py-6 text-center text-sm text-muted-foreground">
            No variables defined for this environment.
          </p>
        )}
        {variables.map((v) => {
          const isRevealed = revealed.includes(v.id);
          return (
            <div
              key={v.id}
              className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto_auto] items-center gap-2 border-b border-border px-3 py-2 last:border-b-0"
            >
              <Input
                value={v.key}
                onChange={(e) => update(v.id, { key: e.target.value.toUpperCase() })}
                className="h-8 font-mono text-xs"
              />
              <div className="flex items-center gap-1">
                <Input
                  value={v.secret && !isRevealed ? "••••••••••••" : v.value}
                  onChange={(e) => update(v.id, { value: e.target.value })}
                  readOnly={v.secret && !isRevealed}
                  className="h-8 font-mono text-xs"
                />
                {v.secret && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 shrink-0"
                    aria-label={isRevealed ? "Hide secret" : "Reveal secret"}
                    onClick={() =>
                      setRevealed((prev) =>
                        prev.includes(v.id) ? prev.filter((r) => r !== v.id) : [...prev, v.id],
                      )
                    }
                  >
                    {isRevealed ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                  </Button>
                )}
              </div>
              <Select
                value={v.scope}
                onValueChange={(scope) => update(v.id, { scope: scope as EnvironmentVariable["scope"] })}
              >
                <SelectTrigger className="hidden h-8 w-[104px] text-xs sm:flex">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="global">Global</SelectItem>
                  <SelectItem value="suite">Suite</SelectItem>
                  <SelectItem value="run">Run</SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                aria-label="Remove variable"
                onClick={() => onChange(variables.filter((x) => x.id !== v.id))}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-end gap-2 rounded-lg border border-dashed border-border p-3">
        <div className="min-w-[140px] flex-1 space-y-1">
          <Label className="text-xs">Key</Label>
          <Input
            value={draft.key}
            onChange={(e) => setDraft({ ...draft, key: e.target.value })}
            placeholder="API_TOKEN"
            className="h-8 font-mono text-xs"
          />
        </div>
        <div className="min-w-[180px] flex-[1.4] space-y-1">
          <Label className="text-xs">Value</Label>
          <Input
            value={draft.value}
            onChange={(e) => setDraft({ ...draft, value: e.target.value })}
            placeholder="value"
            className="h-8 font-mono text-xs"
          />
        </div>
        <div className="flex items-center gap-2 pb-1.5">
          <Switch
            id="secret"
            checked={draft.secret}
            onCheckedChange={(secret) => setDraft({ ...draft, secret })}
          />
          <Label htmlFor="secret" className="inline-flex items-center gap-1 text-xs">
            <KeyRound className="size-3" /> Secret
          </Label>
        </div>
        <Button size="sm" className="h-8" onClick={add}>
          <Plus className="size-3.5" /> Add
        </Button>
      </div>
    </div>
  );
}
