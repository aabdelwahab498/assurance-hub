/** Global Search — domain events. */
import type { DomainEvent } from "../common";

export type SearchExecutedEvent = DomainEvent<"search.executed", { query: string; resultCount: number }>;

export type SearchEvent = SearchExecutedEvent;
