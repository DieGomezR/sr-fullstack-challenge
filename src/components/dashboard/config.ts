import { AlertTriangle, ShieldAlert, Zap, type LucideIcon } from "lucide-react";

import {
  ALL_CHANNELS_TOPIC,
  type NotificationInput,
  type NotificationPriority,
} from "@/lib/contracts";

import type { DashboardFilters } from "./types";

export const defaultFilters: DashboardFilters = {
  channel: ALL_CHANNELS_TOPIC,
  priority: "all",
  from: "",
  to: "",
};

export const defaultNotificationFormState: NotificationInput = {
  channel: "warehouse-east",
  title: "Package scanned",
  message: "Order #PKG-1047 entered the outbound queue.",
  priority: "medium",
};

export type BoardLane = {
  key: string;
  title: string;
  description: string;
  priorities: NotificationPriority[];
  accent: string;
  icon: LucideIcon;
};

export const boardLanes: BoardLane[] = [
  {
    key: "critical",
    title: "Critical",
    description: "Immediate incidents.",
    priorities: ["critical"],
    accent: "border-rose-400/20 bg-rose-500/[0.06] text-rose-100",
    icon: ShieldAlert,
  },
  {
    key: "attention",
    title: "Attention",
    description: "High-risk issues.",
    priorities: ["high"],
    accent: "border-amber-400/20 bg-amber-500/[0.06] text-amber-100",
    icon: AlertTriangle,
  },
  {
    key: "stable",
    title: "Stable Flow",
    description: "Regular operations.",
    priorities: ["medium", "low"],
    accent: "border-emerald-400/20 bg-emerald-500/[0.06] text-emerald-100",
    icon: Zap,
  },
];
