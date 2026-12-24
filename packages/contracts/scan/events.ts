/** Scan module — domain events. */
import type { DomainEvent, ID, Severity } from "../common";
import type { ScanKind } from "./enums";

export type ScanQueuedEvent = DomainEvent<"scan.queued", { scanId: ID; kind: ScanKind }>;
export type ScanStartedEvent = DomainEvent<"scan.started", { scanId: ID; kind: ScanKind }>;
export type ScanProgressedEvent = DomainEvent<"scan.progressed", { scanId: ID; progress: number; phase: string }>;
export type ScanCompletedEvent = DomainEvent<
  "scan.completed",
  { scanId: ID; kind: ScanKind; findings: Record<Severity, number> }
>;
export type ScanFailedEvent = DomainEvent<"scan.failed", { scanId: ID; reason: string }>;
export type ScanCancelledEvent = DomainEvent<"scan.cancelled", { scanId: ID }>;
export type ScanReverifyRequestedEvent = DomainEvent<
  "scan.reverify.requested",
  { scanId: ID; findingId: ID; baselineScanId?: ID }
>;
export type ScanReverifyCompletedEvent = DomainEvent<
  "scan.reverify.completed",
  { scanId: ID; findingId: ID; outcome: "passed" | "failed" | "needs-review" }
>;

export type ScanEvent =
  | ScanQueuedEvent
  | ScanStartedEvent
  | ScanProgressedEvent
  | ScanCompletedEvent
  | ScanFailedEvent
  | ScanCancelledEvent
  | ScanReverifyRequestedEvent
  | ScanReverifyCompletedEvent;
