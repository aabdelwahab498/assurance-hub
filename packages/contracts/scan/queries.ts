/** Scan module — read-side queries. */
import type { ID, Query, QueryParams } from "../common";
import type { ScanKind } from "./enums";

export type ListScansQuery = Query<"scan.list", { kind?: ScanKind; params?: QueryParams }>;
export type GetScanByIdQuery = Query<"scan.getById", { id: ID }>;
export type GetScanQueueQuery = Query<"scan.queue", { kind?: ScanKind }>;
export type GetScanLogsQuery = Query<"scan.logs", { id: ID }>;
export type ListScanProfilesQuery = Query<"scan.profiles.list", { kind?: ScanKind }>;
export type CompareScansQuery = Query<"scan.compare", { baselineId: ID; candidateId: ID }>;

export type ScanQuery =
  | ListScansQuery
  | GetScanByIdQuery
  | GetScanQueueQuery
  | GetScanLogsQuery
  | ListScanProfilesQuery
  | CompareScansQuery;
