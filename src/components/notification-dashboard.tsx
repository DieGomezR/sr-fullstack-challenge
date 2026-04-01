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
  notificationEventSchema,
  type ApiResponse,
  type NotificationRecord,
} from "@/lib/contracts";
import { CreateNotificationPanel } from "@/components/dashboard/create-notification-panel";
import { FiltersPanel } from "@/components/dashboard/filters-panel";
import { HeroOverview } from "@/components/dashboard/hero-overview";
import { OperationsSurface } from "@/components/dashboard/operations-surface";
import type {
  ConnectionState,
  DashboardFilters,
} from "@/components/dashboard/types";
import {
  defaultFilters,
  defaultFormState,
  loadDashboard,
  parseErrorMessage,
} from "@/components/dashboard/utils";

export function NotificationDashboard() {
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [channels, setChannels] = useState<
    Awaited<ReturnType<typeof loadDashboard>>["channels"]
  >([]);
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
      <HeroOverview connectionState={connectionState} />

      <section className="grid gap-6 xl:grid-cols-[340px,minmax(0,1fr)]">
        <aside className="space-y-6">
          <FiltersPanel
            channels={channels}
            filters={filters}
            searchTerm={searchTerm}
            loading={loading}
            isFilterPending={isFilterPending}
            onSearchChange={setSearchTerm}
            onFilterChange={patchFilters}
          />

          <CreateNotificationPanel
            formState={formState}
            submitError={submitError}
            isSubmitting={isSubmitting}
            onSubmit={handleSubmit}
            onChange={(patch) =>
              setFormState((current) => ({
                ...current,
                ...patch,
              }))
            }
          />
        </aside>

        <OperationsSurface
          channels={channels}
          visibleNotifications={visibleNotifications}
          loading={loading}
          dataError={dataError}
          onRefresh={() => void performRefresh()}
        />
      </section>
    </main>
  );
}
