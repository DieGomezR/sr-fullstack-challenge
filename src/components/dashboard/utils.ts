import {
  ALL_CHANNELS_TOPIC,
  buildNotificationSearchParams,
  channelSummarySchema,
  notificationRecordSchema,
  type ApiResponse,
  type ChannelSummary,
  type NotificationInput,
  type NotificationRecord,
} from "@/lib/contracts";

import type { DashboardFilters } from "./types";

export const defaultFilters: DashboardFilters = {
  channel: ALL_CHANNELS_TOPIC,
  priority: "all",
};

export const defaultFormState: NotificationInput = {
  channel: "warehouse-east",
  title: "Package scanned",
  message: "Order #PKG-1047 entered the outbound queue.",
  priority: "medium",
};

export function formatChannel(channel: string) {
  return channel
    .split("-")
    .map((chunk) => chunk.charAt(0).toUpperCase() + chunk.slice(1))
    .join(" ");
}

export function formatTimestamp(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function parseErrorMessage<T>(payload: ApiResponse<T>, fallback: string) {
  return payload.success ? fallback : payload.error.message;
}

export function buildQuery(filters: DashboardFilters) {
  return buildNotificationSearchParams({
    channel: filters.channel === ALL_CHANNELS_TOPIC ? undefined : filters.channel,
    priority: filters.priority === "all" ? undefined : filters.priority,
    limit: 60,
    offset: 0,
  });
}

export async function loadDashboard(filters: DashboardFilters) {
  const query = buildQuery(filters);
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
    channels: channelSummarySchema.array().parse(channelsPayload.data),
  };
}
