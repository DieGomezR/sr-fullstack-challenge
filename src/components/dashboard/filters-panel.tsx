import { ALL_CHANNELS_TOPIC, type ChannelSummary } from "@/lib/contracts";

import type { DashboardFilters } from "./types";
import { formatChannel } from "./utils";

type FiltersPanelProps = {
  channels: ChannelSummary[];
  filters: DashboardFilters;
  searchTerm: string;
  loading: boolean;
  isFilterPending: boolean;
  onSearchChange: (value: string) => void;
  onFilterChange: (patch: Partial<DashboardFilters>) => void;
};

export function FiltersPanel({
  channels,
  filters,
  searchTerm,
  loading,
  isFilterPending,
  onSearchChange,
  onFilterChange,
}: FiltersPanelProps) {
  return (
    <section className="rounded-[28px] border border-white/10 bg-[var(--surface)] p-5">
      <h2 className="text-lg font-medium text-white">Filters</h2>
      <div className="mt-5 space-y-4">
        <div>
          <label className="mb-2 block text-xs uppercase tracking-[0.22em] text-slate-400">
            Search
          </label>
          <input
            value={searchTerm}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Title, message, channel"
            className="h-11 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-white outline-none"
          />
        </div>

        <div>
          <label className="mb-2 block text-xs uppercase tracking-[0.22em] text-slate-400">
            Channel
          </label>
          <select
            value={filters.channel}
            onChange={(event) => onFilterChange({ channel: event.target.value })}
            className="h-11 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-white outline-none"
          >
            <option value={ALL_CHANNELS_TOPIC}>All channels</option>
            {channels.map((channel) => (
              <option key={channel.channel} value={channel.channel}>
                {formatChannel(channel.channel)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-2 block text-xs uppercase tracking-[0.22em] text-slate-400">
            Priority
          </label>
          <select
            value={filters.priority}
            onChange={(event) =>
              onFilterChange({
                priority: event.target.value as DashboardFilters["priority"],
              })
            }
            className="h-11 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-white outline-none"
          >
            <option value="all">All priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
        </div>
      </div>

      <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-slate-300">
        {isFilterPending || loading ? "Syncing dashboard..." : "Filters ready"}
      </div>
    </section>
  );
}
