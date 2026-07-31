import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FileCode2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { PageHeader, PageState, TreeView, type TreeNode } from "@/shared/components";
import { SplitLayout } from "@/shared/layouts";
import type { SourceNode } from "@/services/remediation/types";
import { sourceFileQuery, sourceTreeQuery } from "../queries";
import { FindingPicker, useSelectedFinding } from "../use-selected-finding";

function toTreeNode(node: SourceNode): TreeNode {
  return {
    id: node.path,
    label: node.name,
    meta: node.affected ? "●" : undefined,
    children: node.children?.map(toTreeNode),
  };
}

function findFirstFile(node: SourceNode): SourceNode | undefined {
  if (node.kind === "file") return node;
  for (const child of node.children ?? []) {
    const found = findFirstFile(child);
    if (found) return found;
  }
  return undefined;
}

export function SourcePage() {
  const selected = useSelectedFinding();
  const tree = useQuery(sourceTreeQuery(selected.findingId));
  const [path, setPath] = useState<string | undefined>();

  const defaultPath = useMemo(() => (tree.data ? findFirstFile(tree.data)?.path : undefined), [tree.data]);

  useEffect(() => {
    if (!path && defaultPath) setPath(defaultPath);
  }, [path, defaultPath]);

  const file = useQuery(sourceFileQuery(selected.findingId, path));

  const lines = file.data ? file.data.content.split("\n") : [];

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <PageHeader
        title="Source Explorer"
        description="Browse the repository tree for this finding and inspect the offending lines in context."
        actions={<FindingPicker value={selected.findingId} onChange={selected.select} options={selected.options} />}
      />

      <PageState
        isLoading={selected.isLoading || tree.isLoading}
        isError={selected.isError || tree.isError}
        onRetry={() => {
          selected.refetch();
          tree.refetch();
        }}
        isEmpty={!selected.findingId}
        emptyTitle="No finding selected"
        emptyDescription="Pick a finding above to explore its source tree."
      >
        {tree.data && (
          <div className="panel min-h-[560px] overflow-hidden p-0">
            <SplitLayout
              leftWidth={280}
              left={
                <div className="p-2">
                  <TreeView nodes={[toTreeNode(tree.data)]} selectedId={path} onSelect={setPath} />
                </div>
              }
              right={
                <div className="grid min-h-0 h-full grid-cols-1 xl:grid-cols-[minmax(0,1fr)_260px]">
                  <div className="min-h-0 overflow-auto border-r border-border">
                    {file.isLoading ? (
                      <p className="p-4 text-xs text-muted-foreground">Loading file…</p>
                    ) : file.isError ? (
                      <p className="p-4 text-xs text-critical">Could not load file.</p>
                    ) : file.data ? (
                      <div className="overflow-hidden">
                        <div className="flex items-center gap-2 border-b border-border px-3 py-1.5">
                          <FileCode2 className="size-3.5 text-muted-foreground" />
                          <span className="truncate font-mono text-[11px] text-muted-foreground">{file.data.path}</span>
                          <span className="ml-auto shrink-0 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                            {file.data.language}
                          </span>
                        </div>
                        <div className="flex overflow-auto">
                          <div className="select-none border-r border-border px-2 py-2 text-right font-mono text-[11px] leading-5 text-muted-foreground/60">
                            {lines.map((_, i) => (
                              <div
                                key={i}
                                id={`line-${i + 1}`}
                                className={cn(
                                  i + 1 >= file.data!.highlightFrom && i + 1 <= file.data!.highlightTo && "text-critical",
                                )}
                              >
                                {i + 1}
                              </div>
                            ))}
                          </div>
                          <pre className="min-w-0 flex-1 overflow-auto px-3 py-2 font-mono text-[12px] leading-5">
                            {lines.map((line, i) => (
                              <div
                                key={i}
                                className={cn(
                                  "whitespace-pre",
                                  i + 1 >= file.data!.highlightFrom &&
                                    i + 1 <= file.data!.highlightTo &&
                                    "-mx-3 bg-critical/10 px-3 text-critical",
                                )}
                              >
                                {line || " "}
                              </div>
                            ))}
                          </pre>
                        </div>
                      </div>
                    ) : (
                      <p className="p-4 text-xs text-muted-foreground">Select a file from the tree.</p>
                    )}
                  </div>
                  <div className="min-h-0 overflow-auto p-3">
                    <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Occurrences
                    </h3>
                    {file.data ? (
                      <div className="space-y-2">
                        <button
                          onClick={() =>
                            document
                              .getElementById(`line-${file.data!.highlightFrom}`)
                              ?.scrollIntoView({ block: "center", behavior: "smooth" })
                          }
                          className="w-full rounded-md border border-critical/30 bg-critical/10 p-2 text-left text-xs text-critical hover:bg-critical/20"
                        >
                          <p className="font-mono">
                            Line {file.data.highlightFrom}
                            {file.data.highlightTo !== file.data.highlightFrom ? `–${file.data.highlightTo}` : ""}
                          </p>
                          <p className="mt-0.5 text-[11px] opacity-80">Finding occurrence</p>
                        </button>
                        <div className="rounded-md border border-border p-2 text-[11px] text-muted-foreground">
                          <p>Repository: {file.data.repository}</p>
                          <p>Branch: {file.data.branch}</p>
                          <p className="truncate">Last commit: {file.data.lastCommit}</p>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          className="w-full text-xs"
                          onClick={() =>
                            document
                              .getElementById(`line-${file.data!.highlightFrom}`)
                              ?.scrollIntoView({ block: "center", behavior: "smooth" })
                          }
                        >
                          Jump to line
                        </Button>
                      </div>
                    ) : (
                      <p className="text-[11px] text-muted-foreground">No occurrences to display.</p>
                    )}
                  </div>
                </div>
              }
            />
          </div>
        )}
      </PageState>
    </div>
  );
}
