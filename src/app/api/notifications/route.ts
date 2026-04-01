import { NextRequest, NextResponse } from "next/server";

import {
  buildNotificationSearchParams,
  notificationFiltersSchema,
  notificationInputSchema,
} from "@/lib/contracts";
import { relayNotificationService } from "@/lib/notification-service";
import { fail, validationDetails } from "@/lib/response";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const parsed = notificationFiltersSchema.safeParse(
    Object.fromEntries(request.nextUrl.searchParams.entries())
  );

  if (!parsed.success) {
    return NextResponse.json(
      fail(
        "invalid_query",
        "The query filters are invalid.",
        validationDetails(parsed.error)
      ),
      {
        status: 400,
      }
    );
  }

  const search = buildNotificationSearchParams(parsed.data);

  return relayNotificationService(
    `/notifications${search ? `?${search}` : ""}`
  );
}

export async function POST(request: NextRequest) {
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      fail("invalid_json", "The request body must be valid JSON."),
      {
        status: 400,
      }
    );
  }

  const parsed = notificationInputSchema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json(
      fail(
        "invalid_body",
        "The request body is invalid.",
        validationDetails(parsed.error)
      ),
      {
        status: 400,
      }
    );
  }

  return relayNotificationService("/notifications", {
    method: "POST",
    body: JSON.stringify(parsed.data),
  });
}
