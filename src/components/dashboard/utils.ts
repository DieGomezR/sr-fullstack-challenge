import {
  ALL_CHANNELS_TOPIC,
  buildNotificationSearchParams,
  channelSummarySchema,
  notificationRecordSchema,
  type ApiResponse,
  type ChannelSummary,
  type NotificationPriority,
  type NotificationRecord,
} from "@/lib/contracts";

import type { DashboardFilters } from "./types";

export function formatTimestamp(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function formatRelative(value: string) {
  const minutes = Math.round(Math.abs(Date.now() - new Date(value).getTime()) / 60_000);

  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 1440) return `${Math.round(minutes / 60)}h`;
  return `${Math.round(minutes / 1440)}d`;
}

export function formatChannel(channel: string) {
  return channel
    .split("-")
    .map((chunk) => chunk.charAt(0).toUpperCase() + chunk.slice(1))
    .join(" ");
}

export function channelInitials(channel: string) {
  return channel
    .split("-")
    .slice(0, 2)
    .map((chunk) => chunk.charAt(0).toUpperCase())
    .join("");
}

export function parseErrorMessage<T>(payload: ApiResponse<T>, fallback: string) {
  return payload.success ? fallback : payload.error.message;
}

export function buildNotificationQuery(filters: DashboardFilters) {
  return buildNotificationSearchParams({
    channel: filters.channel === ALL_CHANNELS_TOPIC ? undefined : filters.channel,
    priority: filters.priority === "all" ? undefined : filters.priority,
    from: filters.from ? new Date(filters.from).toISOString() : undefined,
    to: filters.to ? new Date(filters.to).toISOString() : undefined,
    limit: 90,
    offset: 0,
  });
}

export function matchesFilters(notification: NotificationRecord, filters: DashboardFilters) {
  if (filters.channel !== ALL_CHANNELS_TOPIC && notification.channel !== filters.channel) {
    return false;
  }

  if (filters.priority !== "all" && notification.priority !== filters.priority) {
    return false;
  }

  const stamp = new Date(notification.timestamp).getTime();

  if (filters.from && stamp < new Date(filters.from).getTime()) return false;
  if (filters.to && stamp > new Date(filters.to).getTime()) return false;
  return true;
}

export function sortChannels(channels: ChannelSummary[]) {
  return [...channels].sort((left, right) => {
    if (right.notificationCount !== left.notificationCount) {
      return right.notificationCount - left.notificationCount;
    }
    return left.channel.localeCompare(right.channel);
  });
}

export function upsertChannel(channels: ChannelSummary[], notification: NotificationRecord) {
  const current = channels.find((item) => item.channel === notification.channel);

  return sortChannels(
    current
      ? channels.map((item) =>
          item.channel === notification.channel
            ? {
                ...item,
                notificationCount: item.notificationCount + 1,
                lastNotificationAt: notification.timestamp,
              }
            : item
        )
      : [
          ...channels,
          {
            channel: notification.channel,
            notificationCount: 1,
            lastNotificationAt: notification.timestamp,
          },
        ]
  );
}

export function buildVisibleNotificationSummary(
  notifications: NotificationRecord[],
  searchTerm: string
) {
  const term = searchTerm.trim().toLowerCase();
  const visibleNotifications: NotificationRecord[] = [];
  const counts: Record<NotificationPriority, number> = {
    low: 0,
    medium: 0,
    high: 0,
    critical: 0,
  };

  for (const notification of notifications) {
    if (term) {
      const searchableText = [
        notification.channel,
        notification.title,
        notification.message,
      ]
        .join(" ")
        .toLowerCase();

      if (!searchableText.includes(term)) {
        continue;
      }
    }

    visibleNotifications.push(notification);
    counts[notification.priority] += 1;
  }

  return {
    visibleNotifications,
    counts,
    totalVisible: visibleNotifications.length,
  };
}

export async function loadDashboard(filters: DashboardFilters) {
  const query = buildNotificationQuery(filters);
  const [notificationsResponse, channelsResponse] = await Promise.all([
    fetch(`/api/notifications?${query}`, { cache: "no-store" }),
    fetch("/api/channels", { cache: "no-store" }),
  ]);
  const notificationsPayload =
    (await notificationsResponse.json()) as ApiResponse<NotificationRecord[]>;
  const channelsPayload =
    (await channelsResponse.json()) as ApiResponse<ChannelSummary[]>;

  if (!notificationsResponse.ok || !notificationsPayload.success) {
    throw new Error(
      parseErrorMessage(notificationsPayload, "Unable to load notifications.")
    );
  }

  if (!channelsResponse.ok || !channelsPayload.success) {
    throw new Error(parseErrorMessage(channelsPayload, "Unable to load channels."));
  }

  return {
    notifications: notificationRecordSchema.array().parse(notificationsPayload.data),
    channels: sortChannels(channelSummarySchema.array().parse(channelsPayload.data)),
  };
}
