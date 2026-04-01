import { relayNotificationService } from "@/lib/notification-service";

export const dynamic = "force-dynamic";

export async function GET() {
  return relayNotificationService("/channels");
}
