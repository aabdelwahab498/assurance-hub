/** Notifications — domain models. */
import type { AuditableEntity, ID, NotificationType } from "../common";

export interface Notification extends AuditableEntity {
  type: NotificationType;
  title: string;
  body: string;
  read: boolean;
  actorName?: string;
  entityType?: string;
  entityId?: ID;
  href?: string;
}

export type NotificationPreferences = Record<NotificationType, boolean>;
