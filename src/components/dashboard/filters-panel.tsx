import type { ChangeEvent } from "react";

import { Filter, Loader2, Search } from "lucide-react";

import { SectionCardHeader } from "@/components/dashboard/presentation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ALL_CHANNELS_TOPIC, type ChannelSummary } from "@/lib/contracts";

import type { DashboardFilters } from "./types";
import { formatChannel } from "./utils";

type FiltersPanelProps = {
  filters: DashboardFilters;
  isBusy: boolean;
  onClear: () => void;
  onPatchFilters: (patch: Partial<DashboardFilters>) => void;
  onSearchTermChange: (value: string) => void;
  onSetLast24Hours: () => void;
  searchTerm: string;
  sortedChannels: ChannelSummary[];
};

export function FiltersPanel({
  filters,
  isBusy,
  onClear,
  onPatchFilters,
  onSearchTermChange,
  onSetLast24Hours,
  searchTerm,
  sortedChannels,
}: FiltersPanelProps) {
  return (
    <Card className="ops-card py-0">
      <SectionCardHeader
        icon={Filter}
        title="Operational Filters"
        description="Server-side filters plus local search."
      />
      <CardContent className="space-y-4 pt-5 pb-6">
        <div className="relative">
          <label htmlFor="dashboard-search" className="sr-only">
            Search notifications
          </label>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-500" />
          <Input
            id="dashboard-search"
            value={searchTerm}
            onChange={(event) => onSearchTermChange(event.target.value)}
            placeholder="Search by title, message, or channel"
            aria-describedby="filters-status"
            className="h-11 border-white/10 bg-white/[0.04] pl-10 text-white placeholder:text-slate-500"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label
              htmlFor="dashboard-channel-filter"
              className="mono text-[0.68rem] uppercase tracking-[0.24em] text-slate-400"
            >
              Channel
            </label>
            <Select
              value={filters.channel}
              onValueChange={(value) => onPatchFilters({ channel: value })}
            >
              <SelectTrigger
                id="dashboard-channel-filter"
                className="h-11 w-full border-white/10 bg-white/[0.04] text-white"
              >
                <SelectValue placeholder="Channel" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_CHANNELS_TOPIC}>All channels</SelectItem>
                {sortedChannels.map((channel) => (
                  <SelectItem key={channel.channel} value={channel.channel}>
                    {formatChannel(channel.channel)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="dashboard-priority-filter"
              className="mono text-[0.68rem] uppercase tracking-[0.24em] text-slate-400"
            >
              Priority
            </label>
            <Select
              value={filters.priority}
              onValueChange={(value) =>
                onPatchFilters({ priority: value as DashboardFilters["priority"] })
              }
            >
              <SelectTrigger
                id="dashboard-priority-filter"
                className="h-11 w-full border-white/10 bg-white/[0.04] text-white"
              >
                <SelectValue placeholder="Priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label
              htmlFor="dashboard-from-filter"
              className="mono text-[0.68rem] uppercase tracking-[0.24em] text-slate-400"
            >
              From
            </label>
            <Input
              id="dashboard-from-filter"
              type="datetime-local"
              name="from"
              value={filters.from}
              onChange={(event: ChangeEvent<HTMLInputElement>) =>
                onPatchFilters({ from: event.target.value })
              }
              aria-describedby="filters-status"
              className="h-11 border-white/10 bg-white/[0.04] text-white"
            />
          </div>
          <div className="space-y-2">
            <label
              htmlFor="dashboard-to-filter"
              className="mono text-[0.68rem] uppercase tracking-[0.24em] text-slate-400"
            >
              To
            </label>
            <Input
              id="dashboard-to-filter"
              type="datetime-local"
              name="to"
              value={filters.to}
              onChange={(event: ChangeEvent<HTMLInputElement>) =>
                onPatchFilters({ to: event.target.value })
              }
              aria-describedby="filters-status"
              className="h-11 border-white/10 bg-white/[0.04] text-white"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="border-white/10 bg-white/[0.04] text-slate-100 hover:bg-white/[0.08]"
            onClick={onSetLast24Hours}
          >
            Last 24h
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="border-white/10 bg-white/[0.04] text-slate-100 hover:bg-white/[0.08]"
            onClick={() => onPatchFilters({ priority: "critical" })}
          >
            Critical
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-slate-300 hover:bg-white/[0.06] hover:text-white"
            onClick={onClear}
          >
            Clear
          </Button>
        </div>

        <div
          id="filters-status"
          role="status"
          aria-live="polite"
          className="rounded-3xl border border-white/8 bg-white/[0.03] p-4 text-sm text-slate-300"
        >
          <div className="flex items-center justify-between gap-3">
            <span>Status</span>
            {isBusy ? (
              <span className="inline-flex items-center gap-2 text-slate-400">
                <Loader2 className="size-4 animate-spin" />
                Syncing
              </span>
            ) : (
              <span className="text-emerald-200">Ready</span>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
