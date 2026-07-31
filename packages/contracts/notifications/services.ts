/** Notifications — service interfaces. Documentation only; no implementations. */
import type { ID, Paginated, QueryParams } from "../common";
import type { Notification, NotificationPreferences } from "./models";

export interface NotificationService {
  /** Requires `Permission.ProjectRead`. `GET /api/v1/notifications` */
  list(params?: QueryParams): Promise<Paginated<Notification>>;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/notifications/unread-count` */
  unreadCount(): Promise<number>;
  /** Requires `Permission.ProjectWrite`. `PATCH /api/v1/notifications/read` */
  markRead(ids: ID[]): Promise<void>;
  /** Requires `Permission.ProjectWrite`. `PATCH /api/v1/notifications/read-all` */
  markAllRead(): Promise<void>;
  /** Requires `Permission.ProjectWrite`. `DELETE /api/v1/notifications` */
  dismiss(ids: ID[]): Promise<void>;
  /** Requires `Permission.ProjectRead`. Subscribes to a live `WS /api/v1/notifications/stream` channel. */
  subscribe(handler: (notification: Notification) => void): () => void;
  /** Requires `Permission.ProjectRead`. `GET /api/v1/notifications/preferences` */
  preferences(): Promise<NotificationPreferences>;
  /** Requires `Permission.ProjectWrite`. `PATCH /api/v1/notifications/preferences` */
  updatePreferences(next: Partial<NotificationPreferences>): Promise<void>;
}
