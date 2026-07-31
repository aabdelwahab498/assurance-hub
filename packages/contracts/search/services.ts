/** Global Search — service interfaces. Documentation only; no implementations. */
import type { SearchGroup } from "./models";

export interface GlobalSearchService {
  /**
   * Empty query returns the default suggestions (top pages + recent entities).
   * Requires `Permission.ProjectRead`. `GET /api/v1/search?q={query}&limit={limitPerGroup}`
   */
  search(query: string, limitPerGroup?: number): Promise<SearchGroup[]>;
}
