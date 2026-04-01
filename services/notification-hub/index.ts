import { Database } from "bun:sqlite";

import {
  ALL_CHANNELS_TOPIC,
  notificationFiltersSchema,
  notificationInputSchema,
  type NotificationRecord,
  websocketMessageSchema,
} from "../../src/lib/contracts";
import { fail, ok, validationDetails } from "../../src/lib/response";

type SocketData = {
  subscriptions: Set<string>;
};

const port = Number(process.env.HUB_PORT ?? 4001);
const host = process.env.HUB_HOST ?? "0.0.0.0";
const sqlitePath = process.env.SQLITE_PATH ?? "./data/notifications.sqlite";

const db = new Database(sqlitePath, {
  create: true,
});

const schemaSql = await Bun.file(new URL("./schema.sql", import.meta.url)).text();
db.exec(schemaSql);

const insertNotificationQuery = db.query(
  "INSERT INTO notifications (channel, title, message, priority) VALUES (?, ?, ?, ?)"
);

const getNotificationByIdQuery = db.query(
  "SELECT id, channel, title, message, priority, created_at AS timestamp FROM notifications WHERE id = ?"
);

function json(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

function getFiltersFromUrl(url: URL) {
  return notificationFiltersSchema.safeParse(
    Object.fromEntries(url.searchParams.entries())
  );
}

function listNotifications(url: URL) {
  const parsed = getFiltersFromUrl(url);

  if (!parsed.success) {
    return json(
      fail(
        "invalid_query",
        "The query filters are invalid.",
        validationDetails(parsed.error)
      ),
      400
    );
  }

  const filters = parsed.data;
  const whereClauses: string[] = [];
  const bindings: Array<string | number> = [];

  if (filters.channel) {
    whereClauses.push("channel = ?");
    bindings.push(filters.channel);
  }

  if (filters.priority) {
    whereClauses.push("priority = ?");
    bindings.push(filters.priority);
  }

  if (filters.from) {
    whereClauses.push("created_at >= ?");
    bindings.push(filters.from);
  }

  if (filters.to) {
    whereClauses.push("created_at <= ?");
    bindings.push(filters.to);
  }

  const whereClause =
    whereClauses.length > 0 ? `WHERE ${whereClauses.join(" AND ")}` : "";
  const listQuery = db.query<NotificationRecord, Array<string | number>>(
    `
      SELECT
        id,
        channel,
        title,
        message,
        priority,
        created_at AS timestamp
      FROM notifications
      ${whereClause}
      ORDER BY created_at DESC, id DESC
      LIMIT ?
      OFFSET ?
    `
  );
  const countQuery = db.query<{ total: number }, Array<string | number>>(
    `
      SELECT COUNT(*) AS total
      FROM notifications
      ${whereClause}
    `
  );

  const items = listQuery.all(...bindings, filters.limit, filters.offset);
  const countRow = countQuery.get(...bindings);

  return json(
    ok(items, {
      limit: filters.limit,
      offset: filters.offset,
      total: countRow?.total ?? 0,
    })
  );
}

function listChannels() {
  const channels = db
    .query<
      {
        channel: string;
        notificationCount: number;
        lastNotificationAt: string | null;
      },
      []
    >(
      `
        SELECT
          channel,
          COUNT(*) AS notificationCount,
          MAX(created_at) AS lastNotificationAt
        FROM notifications
        GROUP BY channel
        ORDER BY channel ASC
      `
    )
    .all();

  return json(ok(channels));
}

async function createNotification(
  request: Request,
  server: { publish(topic: string, message: string): number }
) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return json(
      fail("invalid_json", "The request body must be valid JSON."),
      400
    );
  }

  const parsed = notificationInputSchema.safeParse(body);

  if (!parsed.success) {
    return json(
      fail(
        "invalid_body",
        "The request body is invalid.",
        validationDetails(parsed.error)
      ),
      400
    );
  }

  const result = insertNotificationQuery.run(
    parsed.data.channel,
    parsed.data.title,
    parsed.data.message,
    parsed.data.priority
  );
  const notification = getNotificationByIdQuery.get(
    Number(result.lastInsertRowid)
  ) as NotificationRecord | null;

  if (!notification) {
    return json(
      fail(
        "notification_creation_failed",
        "The notification was stored but could not be retrieved."
      ),
      500
    );
  }

  const event = JSON.stringify({
    type: "notification.created",
    data: notification,
  });

  server.publish(notification.channel, event);
  server.publish(ALL_CHANNELS_TOPIC, event);

  return json(ok(notification), 201);
}

const server = Bun.serve<SocketData>({
  hostname: host,
  port,
  fetch(request, serverInstance) {
    const url = new URL(request.url);

    if (url.pathname === "/ws") {
      const upgraded = serverInstance.upgrade(request, {
        data: {
          subscriptions: new Set<string>(),
        },
      });

      if (upgraded) {
        return undefined;
      }

      return json(
        fail("upgrade_failed", "Unable to open the WebSocket connection."),
        400
      );
    }

    if (request.method === "GET" && url.pathname === "/health") {
      return json(
        ok({
          status: "ok",
          timestamp: new Date().toISOString(),
        })
      );
    }

    if (request.method === "GET" && url.pathname === "/notifications") {
      return listNotifications(url);
    }

    if (request.method === "POST" && url.pathname === "/notifications") {
      return createNotification(request, serverInstance);
    }

    if (request.method === "GET" && url.pathname === "/channels") {
      return listChannels();
    }

    return json(fail("not_found", "The requested route does not exist."), 404);
  },
  websocket: {
    open(socket) {
      socket.send(
        JSON.stringify({
          type: "connection.ready",
          data: {
            timestamp: new Date().toISOString(),
          },
        })
      );
    },
    message(socket, message) {
      const text = String(message);
      let parsedMessage: unknown;

      try {
        parsedMessage = JSON.parse(text);
      } catch {
        socket.send(
          JSON.stringify(
            fail("invalid_ws_json", "The WebSocket message must be valid JSON.")
          )
        );
        return;
      }

      const parsed = websocketMessageSchema.safeParse(parsedMessage);

      if (!parsed.success) {
        socket.send(
          JSON.stringify(
            fail(
              "invalid_ws_message",
              "The WebSocket message is invalid.",
              validationDetails(parsed.error)
            )
          )
        );
        return;
      }

      for (const channel of parsed.data.channels) {
        if (parsed.data.type === "subscribe") {
          socket.subscribe(channel);
          socket.data.subscriptions.add(channel);
        } else {
          socket.unsubscribe(channel);
          socket.data.subscriptions.delete(channel);
        }
      }

      socket.send(
        JSON.stringify(
          ok({
            type:
              parsed.data.type === "subscribe" ? "subscribed" : "unsubscribed",
            channels: Array.from(socket.data.subscriptions),
          })
        )
      );
    },
    close(socket) {
      for (const channel of socket.data.subscriptions) {
        socket.unsubscribe(channel);
      }

      socket.data.subscriptions.clear();
    },
  },
});

console.log(
  `[notification-hub] listening on http://${server.hostname}:${server.port}`
);
