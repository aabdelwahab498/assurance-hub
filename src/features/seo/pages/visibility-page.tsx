import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { RefreshCw, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MonitoringLayout } from "@/shared/layouts";
import { IssueExplorer, PageState, ToneBadge } from "@/shared/components";
import { visibilityHealthQuery, seoIssuesQuery } from "../queries";

export function VisibilityPage() {
  const healthQuery = useQuery(visibilityHealthQuery());
  const issuesQuery = useQuery(
    seoIssuesQuery({ page: 1, pageSize: 8, sortBy: "seoImpact", sortDir: "desc", filters: { category: "visibility" } }),
  );
  const blockingIssuesQuery = useQuery(
    seoIssuesQuery({
      page: 1,
      pageSize: 8,
      filters: { category: ["indexability", "crawlability", "visibility"] as unknown as string },
    }),
  );

  const health = healthQuery.data;

  return (
    <MonitoringLayout
      title="Search Visibility"
      description="A single view of every signal that determines whether search engines can find, crawl and index this site."
      actions={
        <Button variant="outline" size="sm" onClick={() => { healthQuery.refetch(); issuesQuery.refetch(); blockingIssuesQuery.refetch(); }}>
          <RefreshCw className="size-3.5" /> Refresh
        </Button>
      }
    >
      <PageState isLoading={healthQuery.isLoading} isError={healthQuery.isError} onRetry={() => healthQuery.refetch()} isEmpty={!health}>
        {health && (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <Link to="/seo/indexability" className="panel block p-4 transition-colors hover:border-ring/50">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">Indexability</p>
                <ArrowRight className="size-3.5 text-muted-foreground" />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">Sitemap</p>
              <ToneBadge tone={health.sitemapStatus.present ? "success" : "critical"} className="mt-1">
                {health.sitemapStatus.present ? `${health.sitemapStatus.urls} URLs` : "Missing"}
              </ToneBadge>
            </Link>

            <Link to="/seo/crawlability" className="panel block p-4 transition-colors hover:border-ring/50">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">Crawlability</p>
                <ArrowRight className="size-3.5 text-muted-foreground" />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">Robots.txt</p>
              <ToneBadge tone={health.robotsStatus.present && !health.robotsStatus.disallowAll ? "success" : "critical"} className="mt-1">
                {health.robotsStatus.present ? `${health.robotsStatus.rules} rules` : "Missing"}
              </ToneBadge>
            </Link>

            <Link to="/seo/crawlability" className="panel block p-4 transition-colors hover:border-ring/50">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">Broken links</p>
                <ArrowRight className="size-3.5 text-muted-foreground" />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">Redirect chains</p>
              <ToneBadge tone={health.redirectHealth.loops > 0 ? "critical" : health.redirectHealth.chains > 0 ? "medium" : "success"} className="mt-1">
                {health.redirectHealth.chains} chains · {health.redirectHealth.loops} loops
              </ToneBadge>
            </Link>

            <Link to="/seo/indexability" className="panel block p-4 transition-colors hover:border-ring/50">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">Canonical health</p>
                <ArrowRight className="size-3.5 text-muted-foreground" />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">Correct / missing / conflicting</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                <ToneBadge tone="success">{health.canonicalHealth.correct} correct</ToneBadge>
                <ToneBadge tone={health.canonicalHealth.missing > 0 ? "medium" : "success"}>{health.canonicalHealth.missing} missing</ToneBadge>
                <ToneBadge tone={health.canonicalHealth.conflicting > 0 ? "critical" : "success"}>{health.canonicalHealth.conflicting} conflicting</ToneBadge>
              </div>
            </Link>

            <Link to="/seo/crawlability" className="panel block p-4 transition-colors hover:border-ring/50">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">Redirect health</p>
                <ArrowRight className="size-3.5 text-muted-foreground" />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">Permanent vs temporary</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                <ToneBadge tone="info">{health.redirectHealth.permanent} 301</ToneBadge>
                <ToneBadge tone="medium">{health.redirectHealth.temporary} 302</ToneBadge>
              </div>
            </Link>

            <Link to="/seo/indexability" className="panel block p-4 transition-colors hover:border-ring/50">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">Sitemap &amp; robots status</p>
                <ArrowRight className="size-3.5 text-muted-foreground" />
              </div>
              <p className="mt-2 truncate font-mono text-[11px] text-muted-foreground">{health.sitemapStatus.url}</p>
              <p className="mt-1 truncate font-mono text-[11px] text-muted-foreground">{health.robotsStatus.url}</p>
              <ToneBadge tone={health.sitemapStatus.errors > 0 ? "critical" : "success"} className="mt-1.5">
                {health.sitemapStatus.errors} sitemap errors
              </ToneBadge>
            </Link>
          </div>
        )}
      </PageState>

      <div className="panel mt-4 space-y-3 p-4">
        <p className="text-sm font-medium">Top blocking findings</p>
        <PageState
          isLoading={blockingIssuesQuery.isLoading}
          isError={blockingIssuesQuery.isError}
          onRetry={() => blockingIssuesQuery.refetch()}
          isEmpty={(blockingIssuesQuery.data?.items.length ?? 0) === 0}
          emptyDescription="No findings are currently blocking search visibility."
        >
          <IssueExplorer issues={blockingIssuesQuery.data?.items ?? []} emptyMessage="No blocking findings." />
        </PageState>
      </div>
    </MonitoringLayout>
  );
}
