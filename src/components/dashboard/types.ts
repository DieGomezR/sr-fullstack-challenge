import type { NotificationPriority } from "@/lib/contracts";

export type ConnectionState = "connecting" | "connected" | "disconnected";

export type DashboardFilters = {
  channel: string;
  priority: NotificationPriority | "all";
  from: string;
  to: string;
};
