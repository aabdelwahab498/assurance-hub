/** Notifications — domain events. */
import type { DomainEvent, ID, NotificationType } from "../common";

export type NotificationCreatedEvent = DomainEvent<"notifications.created", { notificationId: ID; type: NotificationType }>;
export type NotificationReadEvent = DomainEvent<"notifications.read", { notificationIds: ID[] }>;
export type NotificationDismissedEvent = DomainEvent<"notifications.dismissed", { notificationIds: ID[] }>;

export type NotificationsEvent = NotificationCreatedEvent | NotificationReadEvent | NotificationDismissedEvent;
