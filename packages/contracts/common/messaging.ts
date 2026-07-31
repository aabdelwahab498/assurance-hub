/**
 * Generic messaging envelopes shared across all bounded contexts:
 * domain events, commands, and queries. Framework-free.
 */
import type { ID, ISODateString } from "./primitives";

/** Canonical domain event envelope emitted by any aggregate in this package. */
export interface DomainEvent<TName extends string = string, TPayload = unknown> {
  id: ID;
  name: TName;
  occurredAt: ISODateString;
  tenantId: ID;
  workspaceId?: ID;
  actorId?: ID;
  correlationId?: ID;
  causationId?: ID;
  version: number;
  payload: TPayload;
}

/** A write-intent request dispatched into a module's application layer. */
export interface Command<TName extends string = string, TPayload = unknown> {
  name: TName;
  issuedAt: ISODateString;
  tenantId: ID;
  actorId?: ID;
  correlationId?: ID;
  payload: TPayload;
}

/** A read-intent request dispatched into a module's application layer. */
export interface Query<TName extends string = string, TPayload = unknown> {
  name: TName;
  issuedAt: ISODateString;
  tenantId: ID;
  actorId?: ID;
  payload: TPayload;
}

/** Contract for a subscriber reacting to a specific domain event shape. */
export interface EventHandler<T extends DomainEvent> {
  handle(event: T): Promise<void>;
}
