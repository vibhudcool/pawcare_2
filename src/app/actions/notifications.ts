"use server";

import { revalidatePath } from "next/cache";

import { fail, messageFor, ok } from "@/lib/actions";
import { requireUser } from "@/lib/session";
import {
  markAllRead,
  markRead,
  registerPushSubscription,
  removePushSubscription,
} from "@/services/notifications.service";
import type { ActionResult } from "@/types";

export async function markNotificationRead(notificationId: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    await markRead(user.id, notificationId);
    revalidatePath("/notifications");
    return ok();
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function markAllNotificationsRead(): Promise<ActionResult> {
  try {
    const user = await requireUser();
    await markAllRead(user.id);
    revalidatePath("/notifications");
    return ok(undefined, "All caught up");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function savePushSubscription(input: {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}): Promise<ActionResult> {
  try {
    const user = await requireUser();
    if (!input?.endpoint || !input.keys?.p256dh || !input.keys?.auth) return fail("Invalid subscription");
    await registerPushSubscription(user.id, input, null);
    revalidatePath("/settings");
    return ok(undefined, "Push notifications enabled on this device");
  } catch (error) {
    return fail(messageFor(error));
  }
}

export async function deletePushSubscription(endpoint: string): Promise<ActionResult> {
  try {
    await requireUser();
    await removePushSubscription(endpoint);
    revalidatePath("/settings");
    return ok(undefined, "Push notifications disabled on this device");
  } catch (error) {
    return fail(messageFor(error));
  }
}
