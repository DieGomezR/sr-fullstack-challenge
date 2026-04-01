import { Activity } from "lucide-react";

import { NotificationItem, SectionCardHeader } from "@/components/dashboard/presentation";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ChannelSummary, NotificationRecord } from "@/lib/contracts";
import { cn } from "@/lib/utils";

import { boardLanes } from "./config";
import { channelInitials, formatChannel, formatTimestamp } from "./utils";

type OperationsSurfaceProps = {
  dataError: string | null;
  loading: boolean;
  onSelectChannel: (channel: string) => void;
  sortedChannels: ChannelSummary[];
  totalVisible: number;
  visibleNotifications: NotificationRecord[];
};

export function OperationsSurface({
  dataError,
  loading,
  onSelectChannel,
  sortedChannels,
  totalVisible,
  visibleNotifications,
}: OperationsSurfaceProps) {
  return (
    <Card className="ops-card py-0">
      <SectionCardHeader
        icon={Activity}
        title="Operations Surface"
        description="Live feed, priority board, and channel summary."
      />
      <CardContent className="p-0">
        <Tabs defaultValue="feed" className="gap-0">
          <div className="flex items-center justify-between gap-3 border-b border-white/8 px-6 py-4">
            <TabsList aria-label="Operational views" className="bg-white/[0.05]">
              <TabsTrigger value="feed">Live Feed</TabsTrigger>
              <TabsTrigger value="board">Priority Board</TabsTrigger>
              <TabsTrigger value="channels">Channels</TabsTrigger>
            </TabsList>
            <span className="mono text-sm uppercase tracking-[0.16em] text-slate-400">
              {totalVisible} items
            </span>
          </div>

          <TabsContent value="feed" className="m-0">
            <ScrollArea id="operations-feed" className="h-[760px] px-6 pt-5 pb-6">
              {loading ? (
                <div className="space-y-4">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <div
                      key={index}
                      className="rounded-3xl border border-white/8 bg-white/[0.03] p-5"
                    >
                      <Skeleton className="h-4 w-28 bg-white/[0.08]" />
                      <Skeleton className="mt-4 h-6 w-64 bg-white/[0.08]" />
                      <Skeleton className="mt-3 h-4 w-full bg-white/[0.08]" />
                    </div>
                  ))}
                </div>
              ) : dataError ? (
                <div
                  role="alert"
                  className="rounded-3xl border border-rose-400/20 bg-rose-500/10 p-5 text-sm text-rose-100"
                >
                  {dataError}
                </div>
              ) : visibleNotifications.length === 0 ? (
                <div className="ops-grid rounded-[32px] border border-dashed border-white/10 bg-white/[0.03] px-6 py-16 text-center">
                  <p className="text-xl font-medium text-white">
                    There are no notifications for these filters.
                  </p>
                  <p className="mt-3 text-sm leading-7 text-slate-400">
                    Adjust the channel, priority, or create an event from the side panel.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {visibleNotifications.map((notification) => (
                    <NotificationItem key={notification.id} notification={notification} />
                  ))}
                </div>
              )}
            </ScrollArea>
          </TabsContent>

          <TabsContent value="board" className="m-0 px-6 pt-5 pb-6">
            <div className="grid gap-4 xl:grid-cols-3">
              {boardLanes.map((lane) => {
                const LaneIcon = lane.icon;
                const items = visibleNotifications.filter((notification) =>
                  lane.priorities.includes(notification.priority)
                );

                return (
                  <div key={lane.key} className={cn("rounded-[30px] border p-4", lane.accent)}>
                    <div className="mb-4 flex items-start justify-between gap-3">
                      <div>
                        <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-current/20 px-3 py-1 text-xs">
                          <LaneIcon className="size-3.5" />
                          {lane.title}
                        </div>
                        <p className="text-sm leading-6 text-slate-300">{lane.description}</p>
                      </div>
                      <Badge
                        variant="outline"
                        className="border-white/10 bg-white/[0.05] text-slate-100"
                      >
                        {items.length}
                      </Badge>
                    </div>

                    <div className="space-y-3">
                      {items.length === 0 ? (
                        <div className="rounded-3xl border border-dashed border-white/10 bg-white/[0.03] px-4 py-10 text-center text-sm text-slate-400">
                          No events.
                        </div>
                      ) : (
                        items
                          .slice(0, 8)
                          .map((notification) => (
                            <NotificationItem
                              key={notification.id}
                              notification={notification}
                              compact
                            />
                          ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </TabsContent>

          <TabsContent value="channels" className="m-0 px-6 pt-5 pb-6">
            <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
              {sortedChannels.map((channel) => (
                <button
                  key={channel.channel}
                  type="button"
                  onClick={() => onSelectChannel(channel.channel)}
                  className="rounded-[28px] border border-white/8 bg-white/[0.03] p-5 text-left transition hover:border-white/15 hover:bg-white/[0.05]"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <Avatar className="size-11 border border-white/10 bg-white/[0.05]">
                        <AvatarFallback className="bg-transparent text-sm text-white">
                          {channelInitials(channel.channel)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-base font-medium text-white">
                          {formatChannel(channel.channel)}
                        </p>
                        <p className="text-sm text-slate-400">
                          {channel.lastNotificationAt
                            ? formatTimestamp(channel.lastNotificationAt)
                            : "No recent activity"}
                        </p>
                      </div>
                    </div>
                    <Badge
                      variant="outline"
                      className="border-white/10 bg-white/[0.05] text-slate-100"
                    >
                      {channel.notificationCount}
                    </Badge>
                  </div>
                </button>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
