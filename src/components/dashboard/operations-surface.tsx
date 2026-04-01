import type { ChannelSummary, NotificationRecord } from "@/lib/contracts";

import { formatChannel, formatTimestamp } from "./utils";

type OperationsSurfaceProps = {
  channels: ChannelSummary[];
  visibleNotifications: NotificationRecord[];
  loading: boolean;
  dataError: string | null;
  onRefresh: () => void;
};

export function OperationsSurface({
  channels,
  visibleNotifications,
  loading,
  dataError,
  onRefresh,
}: OperationsSurfaceProps) {
  return (
    <section className="rounded-[28px] border border-white/10 bg-[var(--surface)] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <h2 className="text-lg font-medium text-white">Live feed</h2>
          <p className="mt-2 text-sm text-slate-400">
            {visibleNotifications.length} visible notifications
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-white transition hover:bg-white/[0.08]"
        >
          Refresh
        </button>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {channels.map((channel) => (
          <div
            key={channel.channel}
            className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-4"
          >
            <p className="text-sm font-medium text-white">
              {formatChannel(channel.channel)}
            </p>
            <p className="mt-2 text-sm text-slate-400">
              {channel.notificationCount} events
            </p>
          </div>
        ))}
      </div>

      <div className="mt-5 h-[640px] overflow-y-auto pr-1">
        {loading ? (
          <div className="rounded-[24px] border border-dashed border-white/10 bg-white/[0.03] px-6 py-16 text-center text-slate-400">
            Loading notifications...
          </div>
        ) : dataError ? (
          <div className="rounded-[24px] border border-rose-400/20 bg-rose-500/10 px-6 py-4 text-sm text-rose-100">
            {dataError}
          </div>
        ) : visibleNotifications.length === 0 ? (
          <div className="rounded-[24px] border border-dashed border-white/10 bg-white/[0.03] px-6 py-16 text-center text-slate-400">
            No notifications match the current filters.
          </div>
        ) : (
          <div className="space-y-4">
            {visibleNotifications.map((notification) => (
              <article
                key={notification.id}
                className="rounded-[24px] border border-white/10 bg-white/[0.03] p-5"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-[0.18em] text-slate-400">
                  <span>{formatChannel(notification.channel)}</span>
                  <span className="rounded-full border border-white/10 px-2 py-1 text-[0.68rem] text-slate-200">
                    {notification.priority}
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-medium text-white">
                  {notification.title}
                </h3>
                <p className="mt-3 text-sm leading-7 text-slate-300">
                  {notification.message}
                </p>
                <p className="mt-4 text-xs text-slate-500">
                  {formatTimestamp(notification.timestamp)}
                </p>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
