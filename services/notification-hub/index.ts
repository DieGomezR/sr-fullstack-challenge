const host = process.env.HUB_HOST ?? "0.0.0.0";
const port = Number(process.env.HUB_PORT ?? 4001);

function json(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

const server = Bun.serve({
  hostname: host,
  port,
  fetch(request) {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/health") {
      return json({
        status: "ok",
        service: "notification-hub",
        timestamp: new Date().toISOString(),
      });
    }

    return json(
      {
        success: false,
        error: {
          code: "not_ready",
          message: "Notification hub skeleton is running.",
        },
      },
      404
    );
  },
});

console.log(
  `[notification-hub] listening on http://${server.hostname}:${server.port}`
);
