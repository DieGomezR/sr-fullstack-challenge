import { z } from "zod";

export const ALL_CHANNELS_TOPIC = "__all__";

export function normalizeChannel(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

const rawChannelSchema = z.string().trim().min(1).max(60);
const isoDateSchema = z.string().datetime({ offset: true });

export const channelSchema = rawChannelSchema
  .transform(normalizeChannel)
  .refine((value) => value.length > 0, {
    message: "The channel must contain alphanumeric characters.",
  });

export const prioritySchema = z.enum(["low", "medium", "high", "critical"]);

export const notificationInputSchema = z.object({
  channel: channelSchema,
  title: z.string().trim().min(1).max(120),
  message: z.string().trim().min(1).max(600),
  priority: prioritySchema,
});

export const notificationFiltersSchema = z
  .object({
    channel: channelSchema.optional(),
    priority: prioritySchema.optional(),
    from: isoDateSchema.optional(),
    to: isoDateSchema.optional(),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    offset: z.coerce.number().int().min(0).default(0),
  })
  .refine(
    (value) => {
      if (!value.from || !value.to) {
        return true;
      }

      return new Date(value.from) <= new Date(value.to);
    },
    {
      message: "The date range is invalid.",
      path: ["to"],
    }
  );

export const notificationRecordSchema = z.object({
  id: z.number().int().positive(),
  channel: z.string(),
  title: z.string(),
  message: z.string(),
  priority: prioritySchema,
  timestamp: isoDateSchema,
});

export const channelSummarySchema = z.object({
  channel: z.string(),
  notificationCount: z.number().int().nonnegative(),
  lastNotificationAt: isoDateSchema.nullable(),
});

const subscribableChannelSchema = z.union([
  z.literal(ALL_CHANNELS_TOPIC),
  channelSchema,
]);

export const subscribeMessageSchema = z.object({
  type: z.literal("subscribe"),
  channels: z.array(subscribableChannelSchema).min(1).max(25),
});

export const unsubscribeMessageSchema = z.object({
  type: z.literal("unsubscribe"),
  channels: z.array(subscribableChannelSchema).min(1).max(25),
});

export const websocketMessageSchema = z.discriminatedUnion("type", [
  subscribeMessageSchema,
  unsubscribeMessageSchema,
]);

export const notificationEventSchema = z.object({
  type: z.literal("notification.created"),
  data: notificationRecordSchema,
});

export type NotificationPriority = z.infer<typeof prioritySchema>;
export type NotificationInput = z.infer<typeof notificationInputSchema>;
export type NotificationFilters = z.infer<typeof notificationFiltersSchema>;
export type NotificationRecord = z.infer<typeof notificationRecordSchema>;
export type ChannelSummary = z.infer<typeof channelSummarySchema>;
export type WebsocketMessage = z.infer<typeof websocketMessageSchema>;
export type NotificationEvent = z.infer<typeof notificationEventSchema>;

export type ApiErrorPayload = {
  code: string;
  message: string;
  details?: unknown;
};

export type ApiResponse<T> =
  | {
      success: true;
      data: T;
      meta?: Record<string, unknown>;
    }
  | {
      success: false;
      error: ApiErrorPayload;
    };

export function buildNotificationSearchParams(filters: Partial<NotificationFilters>) {
  const params = new URLSearchParams();

  if (filters.channel) {
    params.set("channel", filters.channel);
  }

  if (filters.priority) {
    params.set("priority", filters.priority);
  }

  if (filters.from) {
    params.set("from", filters.from);
  }

  if (filters.to) {
    params.set("to", filters.to);
  }

  if (typeof filters.limit === "number") {
    params.set("limit", String(filters.limit));
  }

  if (typeof filters.offset === "number") {
    params.set("offset", String(filters.offset));
  }

  return params.toString();
}
