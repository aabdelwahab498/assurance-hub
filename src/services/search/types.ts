/**
 * Global Search — service contracts.
 *
 * The command palette and the top-bar search field talk to this contract only.
 * The in-memory adapter fans out across the existing module services today; an
 * HTTP adapter will later call `GET /api/search?q=` without any UI change.
 */

export type SearchEntityKind =
  | "page"
  | "project"
  | "vulnerability"
  | "test-case"
  | "finding"
  | "report";

export interface SearchResult {
  id: string;
  kind: SearchEntityKind;
  title: string;
  subtitle: string;
  /** Router path the result navigates to. */
  href: string;
  /** Optional badge rendered on the right of the row (severity, status…). */
  badge?: string;
  /** Lower sorts first inside a group. */
  score: number;
}

export interface SearchGroup {
  kind: SearchEntityKind;
  label: string;
  results: SearchResult[];
}

export interface GlobalSearchService {
  /** Empty query returns the default suggestions (top pages + recent entities). */
  search(query: string, limitPerGroup?: number): Promise<SearchGroup[]>;
}
