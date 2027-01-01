import webpush from "web-push";

import { COLLECTIONS, repo } from "@/lib/db";
import type { PushSubscription } from "@/types";

let configured = false;

export function isPushConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() &&
      process.env.VAPID_PRIVATE_KEY?.trim() &&
      process.env.VAPID_SUBJECT?.trim(),
  );
}

function configure(): boolean {
  if (configured) return true;
  if (!isPushConfigured()) return false;
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT as string,
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY as string,
    process.env.VAPID_PRIVATE_KEY as string,
  );
  configured = true;
  return true;
}

export type PushPayload = {
  title: string;
  body: string;
  href?: string;
  tag?: string;
};

export async function sendWebPush(userId: string, payload: PushPayload): Promise<number> {
  if (!configure()) return 0;
  const subscriptions = await repo<PushSubscription>(COLLECTIONS.pushSubscription).find({ userId });
  let delivered = 0;
  for (const subscription of subscriptions) {
    try {
      await webpush.sendNotification(
        {
          endpoint: subscription.endpoint,
          keys: subscription.keys,
        },
        JSON.stringify(payload),
        { TTL: 60 * 60 * 6 },
      );
      delivered += 1;
    } catch (error) {
      const status = (error as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) {
        await repo<PushSubscription>(COLLECTIONS.pushSubscription).deleteOne({ endpoint: subscription.endpoint });
      }
    }
  }
  return delivered;
}

export function publicVapidKey(): string | null {
  return process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? null;
}
