/** Notifications — queries. */
import type { Query, QueryParams } from "../common";

export type ListNotificationsQuery = Query<"notifications.list", { params?: QueryParams }>;
export type GetUnreadNotificationCountQuery = Query<"notifications.unreadCount", Record<string, never>>;
export type GetNotificationPreferencesQuery = Query<"notifications.getPreferences", Record<string, never>>;

export type NotificationsQuery = ListNotificationsQuery | GetUnreadNotificationCountQuery | GetNotificationPreferencesQuery;
