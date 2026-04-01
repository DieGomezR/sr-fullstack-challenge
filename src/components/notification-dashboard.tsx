"use client";

import {
  type FormEvent,
  useDeferredValue,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useTransition,
} from "react";

import {
  ALL_CHANNELS_TOPIC,
  buildNotificationSearchParams,
  channelSummarySchema,
  notificationEventSchema,
  notificationRecordSchema,
  type ApiResponse,
  type ChannelSummary,
  type NotificationInput,
  type NotificationPriority,
  type NotificationRecord,
} from "@/lib/contracts";

type ConnectionState = "connecting" | "connected" | "disconnected";

type DashboardFilters = {
  channel: string;
  priority: NotificationPriority | "all";
};

const defaultFilters: DashboardFilters = {
  channel: ALL_CHANNELS_TOPIC,
  priority: "all",
};

const defaultFormState: NotificationInput = {
  channel: "warehouse-east",
  title: "Package scanned",
  message: "Order #PKG-1047 entered the outbound queue.",
  priority: "medium",
};

function formatChannel(channel: string) {
  return channel
    .split("-")
    .map((chunk) => chunk.charAt(0).toUpperCase() + chunk.slice(1))
    .join(" ");
}

function formatTimestamp(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function parseErrorMessage<T>(payload: ApiResponse<T>, fallback: string) {
  return payload.success ? fallback : payload.error.message;
}

function buildQuery(filters: DashboardFilters) {
  return buildNotificationSearchParams({
    channel: filters.channel === ALL_CHANNELS_TOPIC ? undefined : filters.channel,
    priority: filters.priority === "all" ? undefined : filters.priority,
    limit: 60,
    offset: 0,
  });
}

async function loadDashboard(filters: DashboardFilters) {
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
    throw new Error(
      parseErrorMessage(channelsPayload, "Unable to load channels.")
    );
  }

  return {
    notifications: notificationRecordSchema.array().parse(notificationsPayload.data),
    channels: channelSummarySchema.array().parse(channelsPayload.data),
  };
}

export function NotificationDashboard() {
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [channels, setChannels] = useState<ChannelSummary[]>([]);
  const [filters, setFilters] = useState<DashboardFilters>(defaultFilters);
  const [searchTerm, setSearchTerm] = useState("");
  const [connectionState, setConnectionState] =
    useState<ConnectionState>("connecting");
  const [loading, setLoading] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formState, setFormState] = useState(defaultFormState);
  const [isFilterPending, startFilterTransition] = useTransition();

  const deferredSearch = useDeferredValue(searchTerm);
  const filtersRef = useRef(filters);
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const reconnectAttemptRef = useRef(0);
  const activeSubscriptionRef = useRef<string | null>(null);
  const requestIdRef = useRef(0);
  const websocketUrl = process.env.NEXT_PUBLIC_WS_URL ?? "ws://localhost:4001/ws";

  async function performRefresh(nextFilters: DashboardFilters = filtersRef.current) {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setDataError(null);

    try {
      const data = await loadDashboard(nextFilters);

      if (requestId !== requestIdRef.current) {
        return;
      }

      setNotifications(data.notifications);
      setChannels(data.channels);
    } catch (error) {
      if (requestId !== requestIdRef.current) {
        return;
      }

      setDataError(
        error instanceof Error ? error.message : "Unable to load dashboard data."
      );
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }

  const refreshDashboard = useEffectEvent(
    (nextFilters: DashboardFilters = filtersRef.current) => {
      void performRefresh(nextFilters);
    }
  );

  const syncSubscription = useEffectEvent((channel: string) => {
    const socket = socketRef.current;

    if (!socket || socket.readyState !== WebSocket.OPEN) {
      return;
    }

    const topic = channel === ALL_CHANNELS_TOPIC ? ALL_CHANNELS_TOPIC : channel;
    const previousTopic = activeSubscriptionRef.current;

    if (previousTopic && previousTopic !== topic) {
      socket.send(JSON.stringify({ type: "unsubscribe", channels: [previousTopic] }));
    }

    if (previousTopic !== topic) {
      socket.send(JSON.stringify({ type: "subscribe", channels: [topic] }));
      activeSubscriptionRef.current = topic;
    }
  });

  const handleSocketMessage = useEffectEvent((rawMessage: string) => {
    let parsed: unknown;

    try {
      parsed = JSON.parse(rawMessage);
    } catch {
      return;
    }

    const event = notificationEventSchema.safeParse(parsed);

    if (!event.success) {
      return;
    }

    const notification = event.data.data;

    if (
      filtersRef.current.channel !== ALL_CHANNELS_TOPIC &&
      notification.channel !== filtersRef.current.channel
    ) {
      return;
    }

    if (
      filtersRef.current.priority !== "all" &&
      notification.priority !== filtersRef.current.priority
    ) {
      return;
    }

    setNotifications((current) =>
      [notification, ...current.filter((item) => item.id !== notification.id)].slice(
        0,
        60
      )
    );
  });

  useEffect(() => {
    filtersRef.current = filters;
    void refreshDashboard(filters);
    syncSubscription(filters.channel);
  }, [filters]);

  useEffect(() => {
    let disposed = false;

    const connect = () => {
      if (disposed) {
        return;
      }

      setConnectionState("connecting");

      const socket = new WebSocket(websocketUrl);
      socketRef.current = socket;

      socket.onopen = () => {
        if (disposed) {
          return;
        }

        reconnectAttemptRef.current = 0;
        setConnectionState("connected");
        activeSubscriptionRef.current = null;
        syncSubscription(filtersRef.current.channel);
      };

      socket.onmessage = (event) => {
        handleSocketMessage(String(event.data));
      };

      socket.onerror = () => {
        socket.close();
      };

      socket.onclose = () => {
        if (disposed) {
          return;
        }

        setConnectionState("disconnected");
        activeSubscriptionRef.current = null;
        reconnectAttemptRef.current += 1;
        const delay = Math.min(1000 * 2 ** (reconnectAttemptRef.current - 1), 10000);
        reconnectTimerRef.current = window.setTimeout(connect, delay);
      };
    };

    connect();

    return () => {
      disposed = true;

      if (reconnectTimerRef.current) {
        window.clearTimeout(reconnectTimerRef.current);
      }

      socketRef.current?.close();
      socketRef.current = null;
      activeSubscriptionRef.current = null;
    };
  }, [websocketUrl]);

  function patchFilters(patch: Partial<DashboardFilters>) {
    startFilterTransition(() => {
      setFilters((current) => ({ ...current, ...patch }));
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const response = await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formState),
      });
      const payload = (await response.json()) as ApiResponse<NotificationRecord>;

      if (!response.ok || !payload.success) {
        throw new Error(parseErrorMessage(payload, "Unable to create notification."));
      }

      setFormState((current) => ({ ...current, title: "", message: "" }));
      await performRefresh();
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "Unable to create notification."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const visibleNotifications = notifications.filter((notification) => {
    const term = deferredSearch.trim().toLowerCase();

    if (!term) {
      return true;
    }

    return [notification.channel, notification.title, notification.message]
      .join(" ")
      .toLowerCase()
      .includes(term);
  });

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <section className="rounded-[30px] border border-white/10 bg-[var(--surface-strong)] p-6 shadow-[0_24px_80px_rgba(3,7,18,0.34)]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.28em] text-orange-200">
              Logistics Notification Hub
            </p>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight text-white">
              Real-time warehouse event monitoring
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-300">
              First functional dashboard version with live updates, channel
              subscriptions, filters, and notification creation from the UI.
            </p>
          </div>

          <div
            className={`rounded-full border px-4 py-2 text-sm ${
              connectionState === "connected"
                ? "border-emerald-400/25 bg-emerald-500/10 text-emerald-100"
                : connectionState === "connecting"
                  ? "border-amber-400/25 bg-amber-500/10 text-amber-100"
                  : "border-rose-400/25 bg-rose-500/10 text-rose-100"
            }`}
          >
            {connectionState === "connected"
              ? "Connected"
              : connectionState === "connecting"
                ? "Connecting"
                : "Disconnected"}
          </div>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[340px,minmax(0,1fr)]">
        <aside className="space-y-6">
          <section className="rounded-[28px] border border-white/10 bg-[var(--surface)] p-5">
            <h2 className="text-lg font-medium text-white">Filters</h2>
            <div className="mt-5 space-y-4">
              <div>
                <label className="mb-2 block text-xs uppercase tracking-[0.22em] text-slate-400">
                  Search
                </label>
                <input
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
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
                  onChange={(event) => patchFilters({ channel: event.target.value })}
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
                    patchFilters({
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

          <section className="rounded-[28px] border border-white/10 bg-[var(--surface)] p-5">
            <h2 className="text-lg font-medium text-white">Create notification</h2>

            <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
              <input
                name="channel"
                value={formState.channel}
                onChange={(event) =>
                  setFormState((current) => ({
                    ...current,
                    channel: event.target.value,
                  }))
                }
                placeholder="warehouse-east"
                className="h-11 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-white outline-none"
              />
              <input
                name="title"
                value={formState.title}
                onChange={(event) =>
                  setFormState((current) => ({
                    ...current,
                    title: event.target.value,
                  }))
                }
                placeholder="Package delayed"
                className="h-11 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-white outline-none"
              />
              <textarea
                name="message"
                value={formState.message}
                onChange={(event) =>
                  setFormState((current) => ({
                    ...current,
                    message: event.target.value,
                  }))
                }
                placeholder="Describe the operational event"
                className="min-h-28 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-white outline-none"
              />
              <select
                value={formState.priority}
                onChange={(event) =>
                  setFormState((current) => ({
                    ...current,
                    priority: event.target.value as NotificationPriority,
                  }))
                }
                className="h-11 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-white outline-none"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>

              {submitError ? (
                <div className="rounded-2xl border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
                  {submitError}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={isSubmitting}
                className="h-11 w-full rounded-2xl bg-orange-400 px-4 font-medium text-slate-950 transition hover:bg-orange-300 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isSubmitting ? "Creating..." : "Create notification"}
              </button>
            </form>
          </section>
        </aside>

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
              onClick={() => void performRefresh()}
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
      </section>
    </main>
  );
}
