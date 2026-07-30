import { useMemo, useState } from "react";
import { ChevronRight, Download, Pause, Play, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ExecutionLogEntry } from "@/services/automation/types";

const levelTone: Record<ExecutionLogEntry["level"], string> = {
  debug: "text-muted-foreground",
  info: "text-info",
  warn: "text-medium",
  error: "text-critical",
};

/** Terminal / live-log viewer with level filtering, search and follow mode. */
export function TerminalViewer({
  logs,
  following,
  onToggleFollow,
  onClear,
  onDownload,
  height = 340,
}: {
  logs: ExecutionLogEntry[];
  following?: boolean;
  onToggleFollow?: () => void;
  onClear?: () => void;
  onDownload?: () => void;
  height?: number;
}) {
  const [query, setQuery] = useState("");
  const [levels, setLevels] = useState<ExecutionLogEntry["level"][]>([
    "debug",
    "info",
    "warn",
    "error",
  ]);

  const filtered = useMemo(
    () =>
      logs.filter(
        (l) =>
          levels.includes(l.level) &&
          (!query || `${l.source} ${l.message}`.toLowerCase().includes(query.toLowerCase())),
      ),
    [logs, levels, query],
  );

  const toggleLevel = (level: ExecutionLogEntry["level"]) =>
    setLevels((prev) =>
      prev.includes(level) ? prev.filter((l) => l !== level) : [...prev, level],
    );

  return (
    <div className="flex flex-col overflow-hidden rounded-lg border border-border bg-[color-mix(in_oklab,var(--color-background)_88%,black)]">
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Console
        </span>
        <div className="flex items-center gap-1">
          {(["debug", "info", "warn", "error"] as const).map((level) => (
            <button
              key={level}
              onClick={() => toggleLevel(level)}
              className={cn(
                "rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase transition-colors",
                levels.includes(level)
                  ? cn("border-border bg-muted", levelTone[level])
                  : "border-transparent text-muted-foreground/50",
              )}
            >
              {level}
            </button>
          ))}
        </div>
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter output…"
          className="ml-auto h-7 w-[180px] font-mono text-xs"
        />
        {onToggleFollow && (
          <Button variant="outline" size="sm" className="h-7 text-xs" onClick={onToggleFollow}>
            {following ? <Pause className="size-3" /> : <Play className="size-3" />}
            {following ? "Following" : "Paused"}
          </Button>
        )}
        {onDownload && (
          <Button variant="outline" size="icon" className="size-7" onClick={onDownload} aria-label="Download logs">
            <Download className="size-3" />
          </Button>
        )}
        {onClear && (
          <Button variant="outline" size="icon" className="size-7" onClick={onClear} aria-label="Clear console">
            <Trash2 className="size-3" />
          </Button>
        )}
      </div>
      <div className="overflow-auto p-3 font-mono text-[11.5px] leading-relaxed" style={{ height }}>
        {filtered.length === 0 ? (
          <p className="text-muted-foreground">No output matches the current filters.</p>
        ) : (
          filtered.map((l) => (
            <div key={l.id} className="flex gap-3 whitespace-pre-wrap break-words">
              <span className="shrink-0 text-muted-foreground/70">
                {new Date(l.timestamp).toISOString().slice(11, 23)}
              </span>
              <span className={cn("w-11 shrink-0 uppercase", levelTone[l.level])}>{l.level}</span>
              <span className="w-16 shrink-0 text-muted-foreground/80">{l.source}</span>
              <span className="text-foreground/90">{l.message}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

/** Read-only JSON inspector with collapsible nodes. */
export function JsonViewer({ data, name = "root" }: { data: unknown; name?: string }) {
  return (
    <div className="overflow-auto rounded-lg border border-border bg-muted/30 p-3 font-mono text-xs">
      <JsonNode name={name} value={data} depth={0} />
    </div>
  );
}

function JsonNode({ name, value, depth }: { name: string; value: unknown; depth: number }) {
  const [open, setOpen] = useState(depth < 2);
  const isObject = value !== null && typeof value === "object";

  if (!isObject) {
    const tone =
      typeof value === "number"
        ? "text-medium"
        : typeof value === "boolean"
          ? "text-info"
          : value === null
            ? "text-muted-foreground"
            : "text-success";
    return (
      <div style={{ paddingLeft: depth * 12 }}>
        <span className="text-muted-foreground">{name}: </span>
        <span className={tone}>{JSON.stringify(value)}</span>
      </div>
    );
  }

  const entries = Object.entries(value as Record<string, unknown>);
  return (
    <div style={{ paddingLeft: depth * 12 }}>
      <button
        onClick={() => setOpen(!open)}
        className="inline-flex items-center gap-1 text-foreground hover:text-primary"
      >
        <ChevronRight className={cn("size-3 transition-transform", open && "rotate-90")} />
        <span className="text-muted-foreground">{name}</span>
        <span className="text-muted-foreground/60">
          {Array.isArray(value) ? `[${entries.length}]` : `{${entries.length}}`}
        </span>
      </button>
      {open &&
        entries.map(([k, v]) => <JsonNode key={k} name={k} value={v} depth={depth + 1} />)}
    </div>
  );
}

export interface TreeNode {
  id: string;
  label: string;
  meta?: string;
  children?: TreeNode[];
}

/** Hierarchical tree view (suites → cases → steps). */
export function TreeView({
  nodes,
  selectedId,
  onSelect,
}: {
  nodes: TreeNode[];
  selectedId?: string;
  onSelect?: (id: string) => void;
}) {
  return (
    <div className="space-y-0.5 text-sm">
      {nodes.map((n) => (
        <TreeBranch key={n.id} node={n} depth={0} selectedId={selectedId} onSelect={onSelect} />
      ))}
    </div>
  );
}

function TreeBranch({
  node,
  depth,
  selectedId,
  onSelect,
}: {
  node: TreeNode;
  depth: number;
  selectedId?: string;
  onSelect?: (id: string) => void;
}) {
  const [open, setOpen] = useState(depth === 0);
  const hasChildren = !!node.children?.length;
  return (
    <div>
      <div
        className={cn(
          "flex items-center gap-1.5 rounded-md px-2 py-1.5 transition-colors hover:bg-accent/50",
          selectedId === node.id && "bg-accent text-accent-foreground",
        )}
        style={{ paddingLeft: 8 + depth * 14 }}
      >
        {hasChildren ? (
          <button onClick={() => setOpen(!open)} aria-label="Toggle" className="shrink-0">
            <ChevronRight
              className={cn("size-3.5 text-muted-foreground transition-transform", open && "rotate-90")}
            />
          </button>
        ) : (
          <span className="size-3.5 shrink-0" />
        )}
        <button
          className="min-w-0 flex-1 truncate text-left"
          onClick={() => onSelect?.(node.id)}
        >
          {node.label}
        </button>
        {node.meta && (
          <span className="shrink-0 font-mono text-[10px] text-muted-foreground">{node.meta}</span>
        )}
      </div>
      {open &&
        node.children?.map((child) => (
          <TreeBranch
            key={child.id}
            node={child}
            depth={depth + 1}
            selectedId={selectedId}
            onSelect={onSelect}
          />
        ))}
    </div>
  );
}

/** Minimal code editor surface: gutter + monospace textarea. */
export function CodeEditor({
  value,
  onChange,
  language = "javascript",
  rows = 8,
  readOnly,
}: {
  value: string;
  onChange?: (value: string) => void;
  language?: string;
  rows?: number;
  readOnly?: boolean;
}) {
  const lines = value.split("\n").length;
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-muted/30">
      <div className="flex items-center justify-between border-b border-border px-3 py-1.5">
        <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          {language}
        </span>
        <span className="font-mono text-[10px] text-muted-foreground">{lines} lines</span>
      </div>
      <div className="flex">
        <div className="select-none border-r border-border px-2 py-2 text-right font-mono text-[11px] leading-5 text-muted-foreground/60">
          {Array.from({ length: lines }).map((_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>
        <textarea
          value={value}
          readOnly={readOnly}
          onChange={(e) => onChange?.(e.target.value)}
          rows={rows}
          spellCheck={false}
          className="min-h-0 w-full resize-y bg-transparent px-3 py-2 font-mono text-[12px] leading-5 text-foreground outline-none"
        />
      </div>
    </div>
  );
}

/** Unified diff viewer for logs and payloads. */
export function DiffViewer({
  lines,
}: {
  lines: { line: string; change: "added" | "removed" | "unchanged" }[];
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-border font-mono text-[11.5px]">
      {lines.map((l, i) => (
        <div
          key={i}
          className={cn(
            "flex gap-2 px-3 py-1",
            l.change === "added" && "bg-success/10 text-success",
            l.change === "removed" && "bg-critical/10 text-critical",
            l.change === "unchanged" && "text-muted-foreground",
          )}
        >
          <span className="w-3 shrink-0">
            {l.change === "added" ? "+" : l.change === "removed" ? "−" : " "}
          </span>
          <span className="whitespace-pre-wrap break-words">{l.line}</span>
        </div>
      ))}
    </div>
  );
}
