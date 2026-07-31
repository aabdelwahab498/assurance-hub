import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import {
  ContentScoreCard,
  InspectorPanel,
  MasterDetail,
  PageState,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  ToneBadge,
  TreeView,
  type TreeNode,
} from "@/shared/components";
import { ManagementLayout } from "@/shared/layouts";
import type { ContentAnalysis, HeadingNode } from "@/services/seo/types";
import { contentAnalysesQuery, contentDuplicatesQuery, keywordIntentsQuery, seoAuditsQuery } from "../queries";

function headingToTree(node: HeadingNode, index: number): TreeNode {
  return {
    id: `${node.level}-${index}-${node.text}`,
    label: node.text,
    meta: node.issue ? "⚠" : `H${node.level}`,
    children: node.children.map((c, i) => headingToTree(c, i)),
  };
}

function ContentDetail({ analysis, auditId }: { analysis: ContentAnalysis; auditId: string }) {
  const keywords = useQuery(keywordIntentsQuery(auditId));
  const treeNodes = useMemo(() => analysis.headingOutline.map((n, i) => headingToTree(n, i)), [analysis.headingOutline]);

  return (
    <InspectorPanel title={analysis.title} subtitle={analysis.url}>
      <div className="space-y-5">
        <div className="flex flex-wrap gap-1.5">
          {analysis.thin && <ToneBadge tone="critical">Thin content</ToneBadge>}
          {analysis.duplicateOf && <ToneBadge tone="medium">Duplicate</ToneBadge>}
          <Badge variant="outline" className="text-[10px]">{analysis.wordCount} words</Badge>
          <Badge variant="outline" className="text-[10px]">{analysis.freshnessDays}d fresh</Badge>
          <Badge variant="outline" className="text-[10px]">{analysis.semanticCoverage}% semantic coverage</Badge>
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Heading outline</p>
          {treeNodes.length > 0 ? (
            <TreeView nodes={treeNodes} />
          ) : (
            <p className="text-xs text-muted-foreground">No headings detected on this page.</p>
          )}
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Readability</p>
          <dl className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
            <div><dt className="text-muted-foreground">Flesch-Kincaid</dt><dd className="font-mono">{analysis.readability.fleschKincaid}</dd></div>
            <div><dt className="text-muted-foreground">Grade</dt><dd className="font-mono">{analysis.readability.grade}</dd></div>
            <div><dt className="text-muted-foreground">Avg sentence</dt><dd className="font-mono">{analysis.readability.avgSentenceLength}w</dd></div>
            <div><dt className="text-muted-foreground">Passive voice</dt><dd className="font-mono">{analysis.readability.passiveVoicePct}%</dd></div>
          </dl>
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Keyword intents (audit-wide)</p>
          <PageState isLoading={keywords.isLoading} isError={keywords.isError} onRetry={() => keywords.refetch()} isEmpty={(keywords.data ?? []).length === 0}>
            <ul className="space-y-1.5">
              {(keywords.data ?? []).slice(0, 8).map((k) => (
                <li key={k.keyword} className="flex items-center justify-between rounded-md border border-border px-2.5 py-1.5 text-xs">
                  <span className="truncate font-medium">{k.keyword}</span>
                  <span className="flex items-center gap-1.5">
                    <Badge variant="outline" className="text-[10px] capitalize">{k.intent}</Badge>
                    <span className="font-mono text-[11px] text-muted-foreground">{k.coverage}%</span>
                  </span>
                </li>
              ))}
            </ul>
          </PageState>
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Internal links</p>
          {analysis.internalLinks.length === 0 ? (
            <p className="text-xs text-muted-foreground">No internal links found on this page.</p>
          ) : (
            <ul className="space-y-1">
              {analysis.internalLinks.map((l) => (
                <li key={l.url} className="truncate text-xs">
                  <span className="text-muted-foreground">{l.anchor}</span> → <span className="font-mono">{l.url}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </InspectorPanel>
  );
}

function DuplicateContentTab({ auditId }: { auditId: string }) {
  const query = useQuery(contentDuplicatesQuery(auditId));
  return (
    <PageState isLoading={query.isLoading} isError={query.isError} onRetry={() => query.refetch()} isEmpty={(query.data ?? []).length === 0}>
      <div className="grid gap-3 sm:grid-cols-2">
        {(query.data ?? []).map((group) => (
          <div key={group.id} className="rounded-lg border border-border p-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium">{group.signature}</p>
              <Badge variant="outline" className="text-[10px] capitalize">{group.reason.replace(/-/g, " ")}</Badge>
            </div>
            <ul className="mt-2 space-y-1">
              {group.urls.map((u) => (
                <li key={u} className="truncate font-mono text-[11px] text-muted-foreground">{u}</li>
              ))}
            </ul>
            {group.canonicalTarget && (
              <p className="mt-2 text-[11px] text-muted-foreground">Canonical target: <span className="font-mono">{group.canonicalTarget}</span></p>
            )}
          </div>
        ))}
      </div>
    </PageState>
  );
}

export function ContentPage() {
  const auditsQuery = useQuery(seoAuditsQuery({ page: 1, pageSize: 1 }));
  const auditId = auditsQuery.data?.items[0]?.id ?? "";
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<ContentAnalysis | null>(null);

  const analyses = useQuery({ ...contentAnalysesQuery(auditId, { page, pageSize: 8, search }), enabled: Boolean(auditId) });

  return (
    <ManagementLayout title="Content Intelligence" description="Heading structure, readability, semantic coverage and freshness across analyzed pages.">
      <PageState isLoading={auditsQuery.isLoading} isError={auditsQuery.isError} onRetry={() => auditsQuery.refetch()} isEmpty={!auditId}>
        <Tabs defaultValue="analysis">
          <TabsList>
            <TabsTrigger value="analysis">Content analysis</TabsTrigger>
            <TabsTrigger value="duplicates">Duplicate content</TabsTrigger>
          </TabsList>
          <TabsContent value="analysis" className="space-y-3">
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by URL or title…"
              className="h-9 w-full max-w-sm rounded-md border border-border bg-background px-3 text-sm"
            />
            <PageState
              isLoading={analyses.isLoading}
              isError={analyses.isError}
              onRetry={() => analyses.refetch()}
              isEmpty={analyses.data?.items.length === 0}
            >
              <MasterDetail
                hasSelection={Boolean(selected)}
                list={
                  <div className="grid gap-3 p-1 sm:grid-cols-2">
                    {(analyses.data?.items ?? []).map((a) => (
                      <ContentScoreCard key={a.pageId} analysis={a} onOpen={() => setSelected(a)} />
                    ))}
                  </div>
                }
                detail={selected && <ContentDetail analysis={selected} auditId={auditId} />}
              />
            </PageState>
            {analyses.data && analyses.data.total > 8 && (
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Page {page} of {Math.ceil(analyses.data.total / 8)}</span>
                <div className="flex gap-2">
                  <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="disabled:opacity-40">Previous</button>
                  <button disabled={page * 8 >= analyses.data.total} onClick={() => setPage((p) => p + 1)} className="disabled:opacity-40">Next</button>
                </div>
              </div>
            )}
          </TabsContent>
          <TabsContent value="duplicates">
            <DuplicateContentTab auditId={auditId} />
          </TabsContent>
        </Tabs>
      </PageState>
    </ManagementLayout>
  );
}
