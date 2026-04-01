"use client";

import {
  type FormEvent,
  startTransition,
  useDeferredValue,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useTransition,
} from "react";
import { toast } from "sonner";

import {
  defaultFilters,
  defaultNotificationFormState,
} from "@/components/dashboard/config";
import { CreateNotificationPanel } from "@/components/dashboard/create-notification-panel";
import { FiltersPanel } from "@/components/dashboard/filters-panel";
import { DashboardHero } from "@/components/dashboard/hero-overview";
import { MetricStrip } from "@/components/dashboard/metric-strip";
import { OperationsSurface } from "@/components/dashboard/operations-surface";
import type {
  ConnectionState,
  DashboardFilters,
} from "@/components/dashboard/types";
import {
  buildVisibleNotificationSummary,
  formatChannel,
  loadDashboard,
  matchesFilters,
  parseErrorMessage,
  sortChannels,
  upsertChannel,
} from "@/components/dashboard/utils";
import {
  ALL_CHANNELS_TOPIC,
  notificationEventSchema,
  type ApiResponse,
  type ChannelSummary,
  type NotificationInput,
  type NotificationPriority,
  type NotificationRecord,
} from "@/lib/contracts";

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
  const [formState, setFormState] = useState<NotificationInput>(
    defaultNotificationFormState
  );
  const [isFilterPending, startFilterTransition] = useTransition();

  const deferredSearch = useDeferredValue(searchTerm);
  const filtersRef = useRef(filters);
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const reconnectAttemptRef = useRef(0);
  const activeSubscriptionRef = useRef<string | null>(null);
  const requestIdRef = useRef(0);
  const seenNotificationIdsRef = useRef<Set<number>>(new Set());
  const websocketUrl = process.env.NEXT_PUBLIC_WS_URL ?? "ws://localhost:4001/ws";

  function rememberNotificationId(id: number) {
    const seenNotificationIds = seenNotificationIdsRef.current;

    if (seenNotificationIds.has(id)) {
      return false;
    }

    seenNotificationIds.add(id);

    while (seenNotificationIds.size > 500) {
      const oldestId = seenNotificationIds.values().next().value;

      if (oldestId === undefined) {
        break;
      }

      seenNotificationIds.delete(oldestId);
    }

    return true;
  }

  function mergeNotificationIntoState(notification: NotificationRecord) {
    if (!rememberNotificationId(notification.id)) {
      return;
    }

    setChannels((current) => upsertChannel(current, notification));

    if (!matchesFilters(notification, filtersRef.current)) {
      return;
    }

    setNotifications((current) =>
      [notification, ...current.filter((item) => item.id !== notification.id)].slice(
        0,
        90
      )
    );
  }

  async function performRefresh(nextFilters: DashboardFilters = filtersRef.current) {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setDataError(null);

    try {
      const data = await loadDashboard(nextFilters);

      if (requestId !== requestIdRef.current) {
        return;
      }

      for (const notification of data.notifications) {
        rememberNotificationId(notification.id);
      }

      setNotifications(data.notifications);
      setChannels(data.channels);
    } catch (error) {
      if (requestId !== requestIdRef.current) {
        return;
      }

      setDataError(
        error instanceof Error ? error.message : "Unable to load the dashboard."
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

    mergeNotificationIntoState(notification);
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

  function clearFilters() {
    startTransition(() => {
      setFilters(defaultFilters);
      setSearchTerm("");
    });
  }

  function setLast24Hours() {
    const now = new Date();
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    patchFilters({
      from: yesterday.toISOString().slice(0, 16),
      to: now.toISOString().slice(0, 16),
    });
  }

  function updateFormField(
    field: "channel" | "title" | "message",
    value: string
  ) {
    setFormState((current) => ({ ...current, [field]: value }));
  }

  function updatePriority(priority: NotificationPriority) {
    setFormState((current) => ({ ...current, priority }));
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
        throw new Error(parseErrorMessage(payload, "Unable to create the notification."));
      }

      toast.success("Notification created", {
        description: `${payload.data.title} in ${formatChannel(payload.data.channel)}.`,
      });

      mergeNotificationIntoState(payload.data);
      setFormState((current) => ({ ...current, title: "", message: "" }));
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to create the notification.";

      setSubmitError(message);
      toast.error("Unable to create notification", { description: message });
    } finally {
      setIsSubmitting(false);
    }
  }

  const { visibleNotifications, counts, totalVisible } =
    buildVisibleNotificationSummary(notifications, deferredSearch);
  const criticalRatio = totalVisible
    ? Math.round((counts.critical / totalVisible) * 100)
    : 0;
  const sortedChannels = sortChannels(channels);

  return (
    <main
      id="main-content"
      aria-busy={loading}
      className="mx-auto flex w-full max-w-[1500px] flex-1 flex-col gap-5 px-4 py-5 sm:px-6 lg:px-8"
    >
      <p className="sr-only" aria-live="polite">
        Dashboard status: {loading ? "loading data" : "data updated"}. Connection{" "}
        {connectionState}. {totalVisible} visible events.
      </p>
      <DashboardHero
        connectionState={connectionState}
        loading={loading}
        onLast24Hours={setLast24Hours}
        onRefresh={() => void performRefresh()}
        websocketUrl={websocketUrl}
      />

      <MetricStrip
        channelCount={channels.length}
        criticalCount={counts.critical}
        criticalRatio={criticalRatio}
        focusChannel={filters.channel}
        latestNotificationAt={notifications[0]?.timestamp}
        searchTerm={deferredSearch}
        totalVisible={totalVisible}
      />

      <section className="grid gap-5 xl:grid-cols-[380px,minmax(0,1fr)]">
        <div className="space-y-5">
          <FiltersPanel
            filters={filters}
            isBusy={isFilterPending || loading}
            onClear={clearFilters}
            onPatchFilters={patchFilters}
            onSearchTermChange={setSearchTerm}
            onSetLast24Hours={setLast24Hours}
            searchTerm={searchTerm}
            sortedChannels={sortedChannels}
          />

          <CreateNotificationPanel
            formState={formState}
            isSubmitting={isSubmitting}
            onFieldChange={updateFormField}
            onPriorityChange={updatePriority}
            onSubmit={handleSubmit}
            submitError={submitError}
          />
        </div>

        <OperationsSurface
          dataError={dataError}
          loading={loading}
          onSelectChannel={(channel) => patchFilters({ channel })}
          sortedChannels={sortedChannels}
          totalVisible={totalVisible}
          visibleNotifications={visibleNotifications}
        />
      </section>
    </main>
  );
}
