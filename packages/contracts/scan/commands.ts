/** Scan module — write-side commands. */
import type { Command, ExportFormat, ID } from "../common";
import type { CreateScanRequest } from "./dtos";

export type CreateScanCommand = Command<"scan.create", CreateScanRequest>;
export type CancelScanCommand = Command<"scan.cancel", { id: ID }>;
export type RetryScanCommand = Command<"scan.retry", { id: ID }>;
export type PauseScanCommand = Command<"scan.pause", { id: ID }>;
export type ResumeScanCommand = Command<"scan.resume", { id: ID }>;
export type SaveScanCommand = Command<"scan.save", { id: ID; saved: boolean }>;
export type ExportScanCommand = Command<"scan.export", { id: ID; format: ExportFormat }>;
export type DeleteScanCommand = Command<"scan.delete", { id: ID }>;

export type ScanCommand =
  | CreateScanCommand
  | CancelScanCommand
  | RetryScanCommand
  | PauseScanCommand
  | ResumeScanCommand
  | SaveScanCommand
  | ExportScanCommand
  | DeleteScanCommand;
