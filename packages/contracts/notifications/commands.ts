/** Notifications — commands. */
import type { Command, ID } from "../common";
import type { NotificationPreferences } from "./models";

export type MarkNotificationsReadCommand = Command<"notifications.markRead", { ids: ID[] }>;
export type MarkAllNotificationsReadCommand = Command<"notifications.markAllRead", Record<string, never>>;
export type DismissNotificationsCommand = Command<"notifications.dismiss", { ids: ID[] }>;
export type UpdateNotificationPreferencesCommand = Command<"notifications.updatePreferences", { patch: Partial<NotificationPreferences> }>;

export type NotificationsCommand =
  | MarkNotificationsReadCommand | MarkAllNotificationsReadCommand
  | DismissNotificationsCommand | UpdateNotificationPreferencesCommand;
