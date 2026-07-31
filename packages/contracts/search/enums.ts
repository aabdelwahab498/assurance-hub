/** Global Search — enums. */
export const SearchEntityKind = {
  Page: "page",
  Project: "project",
  Vulnerability: "vulnerability",
  TestCase: "test-case",
  Finding: "finding",
  Report: "report",
} as const;
export type SearchEntityKind = (typeof SearchEntityKind)[keyof typeof SearchEntityKind];
