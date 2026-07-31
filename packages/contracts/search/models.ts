/** Global Search — domain models. */
import type { SearchEntityKind } from "./enums";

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
