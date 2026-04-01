import { Activity, Boxes, ShieldAlert, Warehouse } from "lucide-react";

import { MetricCard } from "@/components/dashboard/presentation";
import { ALL_CHANNELS_TOPIC } from "@/lib/contracts";

import { formatChannel, formatRelative } from "./utils";

type MetricStripProps = {
  channelCount: number;
  criticalCount: number;
  criticalRatio: number;
  focusChannel: string;
  latestNotificationAt?: string;
  searchTerm: string;
  totalVisible: number;
};

export function MetricStrip({
  channelCount,
  criticalCount,
  criticalRatio,
  focusChannel,
  latestNotificationAt,
  searchTerm,
  totalVisible,
}: MetricStripProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <MetricCard
        icon={Activity}
        label="Events in view"
        value={String(totalVisible)}
        hint={searchTerm ? "Filtered by local search" : "Primary dashboard load"}
      />
      <MetricCard
        icon={Boxes}
        label="Channels"
        value={String(channelCount)}
        hint="Persisted channels"
      />
      <MetricCard
        icon={ShieldAlert}
        label="Critical ratio"
        value={`${criticalRatio}%`}
        hint={`${criticalCount} critical alerts`}
      />
      <MetricCard
        icon={Warehouse}
        label="Focus scope"
        value={focusChannel === ALL_CHANNELS_TOPIC ? "All" : formatChannel(focusChannel)}
        hint={
          latestNotificationAt
            ? `Latest event ${formatRelative(latestNotificationAt)}`
            : "Waiting for events"
        }
      />
    </div>
  );
}
