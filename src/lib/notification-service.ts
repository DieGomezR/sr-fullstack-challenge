import { NextResponse } from "next/server";

import { fail } from "@/lib/response";

const defaultNotificationServiceUrl = "http://localhost:4001";

function buildServiceUrl(path: string) {
  const baseUrl =
    process.env.NOTIFICATION_SERVICE_URL ?? defaultNotificationServiceUrl;

  return new URL(path, baseUrl);
}

export async function relayNotificationService(
  path: string,
  init?: RequestInit
) {
  try {
    const response = await fetch(buildServiceUrl(path), {
      ...init,
      cache: "no-store",
      headers: {
        Accept: "application/json",
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...init?.headers,
      },
    });

    const payload = await response
      .json()
      .catch(() =>
        fail(
          "invalid_service_response",
          "The internal service returned an invalid response."
        )
      );

    return NextResponse.json(payload, {
      status: response.status,
    });
  } catch (error) {
    return NextResponse.json(
      fail(
        "notification_service_unavailable",
        "Unable to reach the notification service.",
        {
          cause: error instanceof Error ? error.message : String(error),
        }
      ),
      {
        status: 502,
      }
    );
  }
}
