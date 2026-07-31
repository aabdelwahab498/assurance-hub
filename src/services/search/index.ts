/**
 * Global Search — in-memory adapter.
 *
 * Fans out across the already-registered module services so search never owns
 * its own data. Every branch is individually guarded: one failing module must
 * not take the palette down.
 */
import { pageRegistry } from "@/components/layout/page-registry";
import { projectService } from "@/services/projectService";
import { vulnerabilityService } from "@/services/security";
import { testCaseService } from "@/services/automation";
import { findingExplorerService } from "@/services/remediation";
import { reportCatalogueService } from "@/services/reports";
import type { GlobalSearchService, SearchGroup, SearchResult } from "./types";

const GROUP_LABEL: Record<SearchGroup["kind"], string> = {
  page: "Pages",
  project: "Projects",
  vulnerability: "Vulnerabilities",
  "test-case": "Test cases",
  finding: "Remediation findings",
  report: "Reports",
};

const GROUP_ORDER: SearchGroup["kind"][] = [
  "page",
  "project",
  "vulnerability",
  "finding",
  "test-case",
  "report",
];

/** Cheap relevance: prefix match beats substring match beats fuzzy token match. */
function relevance(haystack: string, needle: string): number | null {
  const h = haystack.toLowerCase();
  const n = needle.toLowerCase();
  if (!n) return 50;
  if (h.startsWith(n)) return 0;
  const idx = h.indexOf(n);
  if (idx >= 0) return 1 + idx / 100;
  const tokens = n.split(/\s+/).filter(Boolean);
  if (tokens.length > 1 && tokens.every((t) => h.includes(t))) return 20;
  return null;
}

function searchPages(query: string, limit: number): SearchResult[] {
  const out: SearchResult[] = [];
  for (const page of pageRegistry) {
    const score = relevance(`${page.label} ${page.group} ${page.keywords}`, query);
    if (score === null) continue;
    out.push({
      id: `page:${page.path}`,
      kind: "page",
      title: page.label,
      subtitle: page.group,
      href: page.path,
      score,
    });
  }
  return out.sort((a, b) => a.score - b.score).slice(0, limit);
}

async function safe<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch {
    return fallback;
  }
}

export const globalSearchService: GlobalSearchService = {
  async search(query, limitPerGroup = 5) {
    const q = query.trim();
    const pages = searchPages(q, q ? limitPerGroup : 6);

    // Entity lookups only run once the query is meaningful — keeps the empty
    // palette instant and avoids fanning out on every keystroke.
    if (q.length < 2) {
      return [{ kind: "page" as const, label: GROUP_LABEL.page, results: pages }].filter(
        (g) => g.results.length > 0,
      );
    }

    const [projects, vulns, cases, findings, reports] = await Promise.all([
      safe(() => projectService.list({ search: q, page: 1, pageSize: limitPerGroup }), {
        items: [],
      } as never),
      safe(() => vulnerabilityService.list({ search: q, page: 1, pageSize: limitPerGroup }), {
        items: [],
      } as never),
      safe(() => testCaseService.list({ search: q, page: 1, pageSize: limitPerGroup }), {
        items: [],
      } as never),
      safe(() => findingExplorerService.list({ search: q, page: 1, pageSize: limitPerGroup }), {
        items: [],
      } as never),
      safe(() => reportCatalogueService.list(), []),
    ]);

    const projectResults: SearchResult[] = (projects.items ?? []).slice(0, limitPerGroup).map(
      (p, i) => ({
        id: `project:${p.id}`,
        kind: "project" as const,
        title: p.name,
        subtitle: `${p.key} · ${p.framework}`,
        href: `/projects/${p.id}`,
        badge: p.environment,
        score: i,
      }),
    );

    const vulnResults: SearchResult[] = (vulns.items ?? []).slice(0, limitPerGroup).map((v, i) => ({
      id: `vuln:${v.id}`,
      kind: "vulnerability" as const,
      title: v.title,
      subtitle: `${v.key} · ${v.assetName ?? v.domain}`,
      href: `/security/vulnerabilities/${v.id}`,
      badge: v.severity,
      score: i,
    }));

    const caseResults: SearchResult[] = (cases.items ?? []).slice(0, limitPerGroup).map((c, i) => ({
      id: `case:${c.id}`,
      kind: "test-case" as const,
      title: c.title,
      subtitle: `${c.key} · ${c.module}`,
      href: `/automation/cases/${c.id}`,
      badge: c.priority,
      score: i,
    }));

    const findingResults: SearchResult[] = (findings.items ?? [])
      .slice(0, limitPerGroup)
      .map((f, i) => ({
        id: `finding:${f.id}`,
        kind: "finding" as const,
        title: f.title,
        subtitle: `${f.module} · ${f.status}`,
        href: "/remediation/explorer",
        badge: f.severity,
        score: i,
      }));

    const reportResults: SearchResult[] = reports
      .filter((r) => relevance(`${r.name} ${r.module}`, q) !== null)
      .slice(0, limitPerGroup)
      .map((r, i) => ({
        id: `report:${r.id}`,
        kind: "report" as const,
        title: r.name,
        subtitle: `${r.module} report`,
        href: "/reports",
        score: i,
      }));

    const byKind: Record<string, SearchResult[]> = {
      page: pages,
      project: projectResults,
      vulnerability: vulnResults,
      "test-case": caseResults,
      finding: findingResults,
      report: reportResults,
    };

    return GROUP_ORDER.map((kind) => ({
      kind,
      label: GROUP_LABEL[kind],
      results: byKind[kind] ?? [],
    })).filter((g) => g.results.length > 0);
  },
};

export type { GlobalSearchService, SearchGroup, SearchResult, SearchEntityKind } from "./types";
