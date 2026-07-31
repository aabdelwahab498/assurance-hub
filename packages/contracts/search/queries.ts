/** Global Search — queries. */
import type { Query } from "../common";

export type GlobalSearchQuery = Query<"search.global", { query: string; limitPerGroup?: number }>;

export type SearchQuery = GlobalSearchQuery;
