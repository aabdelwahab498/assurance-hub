/** Notifications — DTOs. */
import type { ID, NotificationType } from "../common";

export interface CreateNotificationDto {
  type: NotificationType;
  title: string;
  body: string;
  actorName?: string;
  entityType?: string;
  entityId?: ID;
  href?: string;
}

export interface NotificationPreferencesPatchDto {
  [key: string]: boolean | undefined;
}
