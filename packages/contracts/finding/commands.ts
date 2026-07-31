/** Finding module — write-side commands. */
import type { Command, ExportFormat, ID, IssueStatus, QueryParams } from "../common";
import type {
  AssignFindingsRequest,
  BulkUpdateFindingStatusRequest,
  SaveFindingViewRequest,
  SuppressFindingRequest,
  TriageFindingRequest,
} from "./dtos";

export type TriageFindingCommand = Command<"finding.triage", TriageFindingRequest>;
export type SuppressFindingCommand = Command<"finding.suppress", SuppressFindingRequest>;
export type UnsuppressFindingCommand = Command<"finding.unsuppress", { suppressionId: ID }>;
export type AssignFindingsCommand = Command<"finding.assign", AssignFindingsRequest>;
export type BulkUpdateFindingStatusCommand = Command<
  "finding.bulkUpdateStatus",
  BulkUpdateFindingStatusRequest
>;
export type ToggleFindingFavoriteCommand = Command<"finding.toggleFavorite", { id: ID }>;
export type SaveFindingViewCommand = Command<"finding.view.save", SaveFindingViewRequest>;
export type RemoveFindingViewCommand = Command<"finding.view.remove", { id: ID }>;
export type ExportFindingsCommand = Command<
  "finding.export",
  { params: QueryParams; format: ExportFormat }
>;
export type MergeDuplicateFindingsCommand = Command<
  "finding.mergeDuplicates",
  { primaryFindingId: ID; duplicateIds: ID[] }
>;

export type FindingCommand =
  | TriageFindingCommand
  | SuppressFindingCommand
  | UnsuppressFindingCommand
  | AssignFindingsCommand
  | BulkUpdateFindingStatusCommand
  | ToggleFindingFavoriteCommand
  | SaveFindingViewCommand
  | RemoveFindingViewCommand
  | ExportFindingsCommand
  | MergeDuplicateFindingsCommand;
